from rules import *
import time,requests,base64
s=requests.Session()
s.trust_env=False
def enc(x):return base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip('=')
def call(method,path,uid,data=None,verified=True):
 token='owner' if uid=='owner' else enc({'alg':'none'})+'.'+enc(dict(iss='https://securetoken.google.com/demo-pack',aud='demo-pack',sub=uid,user_id=uid,iat=int(time.time()),exp=int(time.time())+3600,email_verified=verified,email='test@example.org'))+'.'
 return s.request(method,'http://127.0.0.1:9123/'+path+'.json?ns=demo-pack'+('&auth='+token if uid and uid!='owner' else ''),headers={'Authorization':'Bearer owner'} if uid=='owner' else {},json=data,timeout=6)
r=call('PUT','.settings/rules','owner',{'rules':fragment})
assert r.ok,r.text
a,b=admins
def push(n,user=a,**changes):
 d=dict(seq=n,by=user,at={'.sv':'timestamp'},kind='agreement',payload='{}')|changes
 return call('PUT','privateLedger2027/r'+str(n),user,d)
def deny(r):assert r.status_code in (401,403),r.text
for u in [None,'outsider']:
 deny(call('GET','privateLedger2027',u))
 deny(push(1,u))
deny(push(2))
for changes in [dict(by=b),dict(at=1),dict(kind='other'),dict(extra=1),dict(payload='')]:deny(push(1,**changes))
r=push(1);assert r.ok,r.text
deny(push(1,b))
deny(push(2,b,kind='import'))
assert push(2,b).ok
deny(call('DELETE','privateLedger2027/r1',a))
deny(call('DELETE','privateLedger2027',b))
assert len(call('GET','privateLedger2027',b).json())==2
print('Rules passed')
assert call('DELETE','privateLedger2027','owner').ok
