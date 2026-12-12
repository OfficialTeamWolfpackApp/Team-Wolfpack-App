from playwright.sync_api import sync_playwright
from pathlib import Path
import re,json,os
os.chdir(Path(__file__).resolve().parents[2])
admin=json.loads(re.search('const admins=new Set[(](.*?)\\);',Path('admin-sponsorship-enquiries.html').read_text())[1])[0]
mock="""
export function initializeApp(){return {}}
export class ReCaptchaEnterpriseProvider{}
export function initializeAppCheck(){}
export function getToken(){return {token:'fixture'}}
export function getDatabase(){}
export function getAuth(){return {currentUser:{email:'test@example.org',emailVerified:true,uid:window.uid}}}
export function onAuthStateChanged(a,cb){window.signout=()=>cb(null);cb(a.currentUser)}
export function ref(db,key){return key}
export function serverTimestamp(){return 1234}
export async function set(key,d){window.record={key,d};if(window.fail)throw Error()}
export function remove(){}
export function onValue(key,cb){if(key==='partnerInbox2027')cb({size:1,forEach:f=>f({val:()=>window.sample})});return ()=>{}}
"""
import base64
def fixture(url):
 html=Path(url.split("?")[0].split("/")[-1]).read_text()
 return re.sub(r"https://www.gstatic.com/firebasejs/12[.]2[.]1/firebase-[a-z-]+[.]js","data:text/javascript;base64,"+base64.b64encode(mock.encode()).decode(),html)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('WOLFPACK_CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 for width in [320,1440]:
  p=b.new_page(viewport={'width':width,'height':900})
  p.set_default_timeout(2200)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on("console",lambda m:print(m.text[:150]))
  p.on("requestfailed",lambda r:print(r.url,r.failure))
  p.route("**/*",lambda r:r.abort())
  p.add_init_script("window.uid=location.pathname.includes('admin-')?"+json.dumps(admin)+":'fixture'")
  p.route("https://fixture.invalid/**",lambda r:r.fulfill(body=fixture(r.request.url),content_type="text/html") if ".html" in r.request.url else r.fulfill(body=b"",status=204))
  p.goto('https://fixture.invalid/sponsorship-apply.html'+'?package=2027-product-partner')
  for k,v in dict(fullName='Test User',businessName='Test',email='test@example.org',location='Town',bio='Example').items():p.fill('#'+k,v)
  p.select_option('#contributionType','product')
  p.check('#contactConsent')
  print(p.inner_text('#accountNote'),errors)
  p.evaluate('window.fail=true')
  p.click('#submitButton')
  assert 'could not' in p.inner_text('#status') and p.input_value('#fullName')=='Test User'
  p.evaluate('window.fail=false')
  p.click('#submitButton')
  p.wait_for_function("document.querySelector('#status').textContent.includes('Application received')")
  record=p.evaluate('window.record')
  assert record['key']=='partnerInbox2027/fixture' and record['d']['proposedAmountPence']==5000
  p.evaluate("window.signout()")
  assert p.is_disabled("#submitButton")
  record['d']['bio']='<img src=x>'
  p.add_init_script('window.sample='+json.dumps(record['d']))
  p.goto('https://fixture.invalid/admin-sponsorship-enquiries.html')
  assert not errors,errors
  assert p.locator('#directInbox summary').count()==1
  assert p.locator('#directInbox img').count()==0
  p.evaluate('window.signout()')
  assert p.locator('#directInbox').text_content()==''
  print(width,'passed')
