import json,re,time,base64,requests,pathlib
def read(name):return (pathlib.Path(__file__).resolve().parents[2]/name).read_text()
plans=json.loads(re.search('const PACKAGE_OPTIONS=(.*);',read('sponsorship-apply.html'))[1])
admins=json.loads(re.search('const admins=new Set[(](.*?)\\);',read('admin-sponsorship-enquiries.html'))[1])
def field(n):return "newData.child('%s').val()"%n
p=field('programme')
a=field('proposedAmountPence')
checks=[]
for kind,opts in plans.items():
 for id,label,fixed,minimum,*rest in opts:
  price='' if minimum is None else f" && {a} {'===' if fixed else '>='} {minimum*100}"
  checks.append(f"({p} === '{kind}' && {field('packageId')} === '{id}'{price})")
required=['contactConsent','createdAt','programme','packageId','email','fullName','location','bio']
rules={'.write':"auth != null && auth.uid === $uid && auth.token.email_verified === true && !data.exists() && newData.exists()",'.validate':f"newData.hasChildren({required}) && ({' || '.join(checks)})",'$other':{'.validate':False}}
def rule(k,v):rules[k]={'.validate':v}
for k,n in dict(fullName=100,email=254,telephone=40,website=300,location=100,bio=1500,message=1500,businessName=120,businessSector=150,displayName=100,socialHandle=150,creatorName=120,portfolio=300,preferredStart=10,contributionType=20,programme=12,packageId=60).items():
 rule(k,f"newData.isString() && newData.val().length <= {n} && newData.val().length >= {2 if k=='fullName' else 1}")
rules['email']['.validate']+=' && newData.val() === auth.token.email'
rule('contactConsent','newData.val() === true')
rule('createdAt','newData.isNumber() && newData.val() === now')
rule('proposedAmountPence','newData.isNumber() && newData.val() >= 0 && newData.val() <= 10000000 && newData.val() % 1 === 0')
rule('contributionType',"(newData.val() === 'financial' || newData.val() === 'product' || newData.val() === 'service' || newData.val() === 'combined')")
for kind,keys in dict(business=['businessName','businessSector'],creator=['creatorName','portfolio'],brand=['businessName','contributionType']).items():
 rules['.validate']+=f" && ({p} !== '{kind}' || newData.hasChildren({keys}))"
for k,kinds in dict(businessName=['brand','business'],businessSector=['business'],displayName=['personal'],socialHandle=['personal'],creatorName=['creator'],portfolio=['creator'],contributionType=['brand']).items():
 rules[k]['.validate']+=" && ("+" || ".join("newData.parent().child('programme').val() === '%s'"%x for x in kinds)+")"
fragment={'partnerInbox2027':{'.read':"auth != null && ("+' || '.join("auth.uid === '%s'"%x for x in admins)+")",'$uid':rules}}
pathlib.Path(__file__).with_name('inbox.fragment.json').write_text(json.dumps(fragment,indent=2)+'\n')
s=requests.Session()
s.trust_env=False
def enc(x):return base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip('=')
def call(method,path,uid,data=None,verified=True):
 token='owner' if uid=='owner' else enc({'alg':'none'})+'.'+enc(dict(iss='https://securetoken.google.com/demo-pack',aud='demo-pack',sub=uid,user_id=uid,iat=int(time.time()),exp=int(time.time())+3600,email_verified=verified,email='test@example.org'))+'.'
 return s.request(method,'http://127.0.0.1:9123/'+path+'.json?ns=demo-pack'+('&auth='+token if uid and uid!='owner' else ''),headers={'Authorization':'Bearer owner'} if uid=='owner' else {},json=data,timeout=6)
r=call('PUT','.settings/rules','owner',{'rules':fragment})
assert r.ok,r.text
root='partnerInbox2027/'
for kind,opts in plans.items():
 for id,label,fixed,minimum,*rest in opts:
  d=dict(programme=kind,packageId=id,email='test@example.org',fullName='Test User',bio='Example',location='Town',contactConsent=True,createdAt={'.sv':'timestamp'})
  if minimum:d.update(proposedAmountPence=minimum*100)
  if kind in ('business','brand'):d.update(businessName='Example')
  if kind=='business':d.update(businessSector='Example')
  if kind=='creator':d.update(creatorName='Example',portfolio='Example')
  if kind=='brand':d.update(contributionType='product')
  for bad in [dict(status='Approved'),dict(email='wrong'),dict(contactConsent=False),dict(packageId='bad'),dict(proposedAmountPence=-1),dict(createdAt=1),dict(bio='x'*1501),dict(proposedAmountPence=None if minimum else 1.5)]:
   assert call('PUT',root+id,id,d|bad).status_code in [401,403],bad
  for uid,verified in [(None,False),('other',True),(id,False)]:
   assert call('PUT',root+id,uid,d,verified).status_code in [401,403]
  r=call('PUT',root+id,id,d)
  assert r.ok,(id,r.text)
  assert call('GET',root+id,id).status_code in [401,403]
  assert call('PUT',root+id,id,d).status_code in [401,403]
  assert call('DELETE',root+id,id).status_code in [401,403]
for admin in admins:assert len(call('GET',root.rstrip('/'),admin).json())==16
print('16 plans, 224 denials and two admin reads passed')
