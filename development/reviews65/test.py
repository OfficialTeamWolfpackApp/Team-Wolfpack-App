from rules import *
import time,requests,base64
s=requests.Session()
s.trust_env=False
def enc(x):return base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip('=')
def call(method,path,uid,data=None,verified=True):
 token='owner' if uid=='owner' else enc({'alg':'none'})+'.'+enc(dict(iss='https://securetoken.google.com/demo-pack',aud='demo-pack',sub=uid,user_id=uid,iat=int(time.time()),exp=int(time.time())+3600,email_verified=verified,email='test@example.org'))+'.'
 return s.request(method,'http://127.0.0.1:9123/'+path+'.json?ns=demo-pack'+('&auth='+token if uid and uid!='owner' else ''),headers={'Authorization':'Bearer owner'} if uid=='owner' else {},json=data,timeout=6)
fragment['partnerInbox2027']={'.read':allow};fragment['sponsorshipApplications']={'.read':allow}
r=call('PUT','.settings/rules','owner',{'rules':fragment})
assert r.ok,r.text
a,b=admins
root='partnerReviews2027'
def push(n,user=a,app='test',**changes):
 d=dict(seq=n,by=user,at={'.sv':'timestamp'},status='Approved')|changes
 return call('PUT',root+'/'+app+'/r'+str(n),user,d)
def deny(r):assert r.status_code in (401,403),r.text
assert call('PUT','partnerInbox2027','owner',{'test':dict(fullName='Test <img>',packageId='2027-bronze',programme='business',createdAt=1700000000000,email='fixture@example.org',bio='Sample',proposedAmountPence=7500),'two':dict(fullName='Other',packageId='2027-media-partner',programme='creator',createdAt=1700000001000)}).ok
for u in [None,'outsider','test']:
 deny(call('GET',root,u));deny(push(1,u))
deny(push(2));deny(push(1,app='missing'))
for changes in [dict(by=b),dict(at=1),dict(status='fake'),dict(extra=1)]:deny(push(1,**changes))
assert push(1).ok
deny(push(1,b))
assert push(2,b,status='Declined').ok
deny(call('DELETE',root+'/test/r1',a));deny(call('DELETE',root,b))
assert call('GET',root,a).ok
assert call('DELETE',root,'owner').ok
print('Rules passed')
