from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re,base64
html=Path('admin-partnership-ledger.html').read_text()
data=dict(schemaVersion=1,agreements=[],transactions=[])
for kind,pkg in zip(['business','personal','creator','brand'],['bronze','pack-member','creator-connect','product-partner']):
 data['agreements'].append(dict(id=kind,programme=kind,name='Test & <img src=x>',packageId='2027-'+pkg,cashPence=7500,inKindPence=0,start='2027-01-01',end='2027-12-31',agreementStatus='signed',renewalStatus='not_contacted'))
data['transactions'].append(dict(id='TWP-TXN-2027-0008',agreementId='business',reference='twp-spn-2027-0003',date='2027-01-01',amountPence=500,status='pending'))
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 from rules import admins
 html=re.sub(r'https://www.gstatic.com/firebasejs/12.2.1/firebase-[a-z-]+.js','/sdk.js',html)
 def page(i,width):
  p=b.new_page(viewport={'width':width,'height':900});p.set_default_timeout(4500)
  p.add_init_script('window.uid='+json.dumps(admins[i]))
  p.on('pageerror',lambda e:print(e));p.on('dialog',lambda d:d.accept());p.on('console',lambda m:print(m.text[:140]))
  p.route('http://127.0.0.1:9030/**',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.url.endswith('html') else r.fulfill(body=Path('firebase64.js' if r.request.url.endswith('sdk.js') else 'development/partnership-2027/ledger.mjs').read_text(),content_type='text/javascript'))
  p.goto('http://127.0.0.1:9030/ledger.html')
  p.wait_for_function('document.querySelector("#sync").innerText.includes("Connected")')
  return p
 p=page(0,320);q=page(1,1440)
 p.set_input_files('#ledgerFile',dict(name='ledger.json',mimeType='application/json',buffer=json.dumps(data).encode()))
 def version(p,n):p.wait_for_function('document.querySelector("#sync").innerText.endsWith("version '+str(n)+'")')
 for t in (p,q):
  version(t,1)
  assert t.is_disabled('#ledgerFile')
  t.select_option('#pAgreement','business');t.fill('#pDate','2027-03-01');t.fill('#pAmount','75');t.select_option('#pStatus','verified')
  assert t.input_value('#pId').endswith('0009')
 p.click('#paymentForm button[type=submit]')
 version(q,2)
 assert q.input_value('#pId').endswith('0010')
 q.fill('#pAmount','-25');q.click('#paymentForm button[type=submit]')
 version(p,3)
 assert 'REF-2027-0001' in p.inner_text('#paymentRows')
 with p.expect_download() as dl:p.click('#exportLedger')
 assert len(json.loads(dl.value.path().read_text())['transactions'])==3
 p.reload();version(p,3)
 for t in (p,q):
  t.select_option('#pAgreement','business');t.fill('#pDate','2027-03-01');t.fill('#pAmount','42')
  t.evaluate('window.hold=true')
  t.click('#paymentForm button[type=submit]')
  assert 'Saving' in t.inner_text('#sync')
 for t in (p,q):t.evaluate('window.hold=false;window.release()')
 for t in (p,q):
  version(t,4)
  assert t.locator('#paymentRows tr').count()==4
 loser,win=sorted([p,q],key=lambda t:not t.input_value('#pAmount'))
 assert loser.input_value('#pAmount')=='42' and not win.input_value('#pAmount')
 assert 'saved first' in loser.inner_text('#message') or 'not confirmed' in loser.inner_text('#message')
 assert loser.input_value('#pId').endswith('0012')
 loser.click('#paymentForm button[type=submit]')
 version(win,5)
 for t in (p,q):t.locator('#paymentRows tr').first.get_by_text('Edit',exact=True).click()
 p.select_option('#pStatus','verified');p.click('#paymentForm button[type=submit]')
 version(q,6)
 q.click('#paymentForm button[type=submit]')
 assert 'changed elsewhere' in q.inner_text('#message')
 assert q.locator('#history li').count()==6
 print('Race, retry and stale edit passed')
 assert p.evaluate('document.documentElement.scrollWidth')==320
 q.click("#paymentForm button[type=reset]")
 p.locator("#agreementRows tr").first.get_by_text("Edit",exact=True).click()
 p.fill("#aName","Updated example")
 p.click("#agreementForm button[type=submit]")
 version(q,7)
 assert "Updated example" in q.inner_text("#agreementRows")
 print("Agreement edit synchronised")
 p.evaluate('window.logout()')
 assert p.is_hidden('#workspace') and not p.inner_text('#paymentRows')
 print('Two sessions passed')
