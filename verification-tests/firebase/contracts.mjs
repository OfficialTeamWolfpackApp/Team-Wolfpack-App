import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {mountContractsRoutes} from '../../development/partnership-2027/agreement-contracts-handler.mjs';
import {createTimedReviewInvitation} from '../../development/partnership-2027/agreement-invitation-validity.mjs';

const require=createRequire(new URL('../../verification/package.json',import.meta.url));
const {initializeApp,deleteApp}=require('firebase-admin/app');
const {getDatabase}=require('firebase-admin/database');
const {getAuth}=require('firebase-admin/auth');
const authHost='127.0.0.1:19099';
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,authHost);
const express=require('express');
const host='127.0.0.1:19019';
assert.equal(process.env.FIREBASE_DATABASE_EMULATOR_HOST,host);
const projectId='demo-wolfpack-ad1';
const apps=['first','second'].map(name=>initializeApp({projectId,databaseURL:'https://'+projectId+'.firebaseio.com'},name));
const roots=apps.map(app=>getDatabase(app).ref('contracts'));
const key={agreementRef:'TW-TEST',revision:1};
const binding={...key,documentHash:'a'.repeat(64),sponsorUid:'sponsor'};
const {token,record}=createTimedReviewInvitation(binding,{now:Date.now()-1000});
const draftInput={packageId:'2027-elite-brand-partner',duration:{type:'ongoing',start:'2027-01-01'},particulars:{},benefits:[]};
const agreement={...binding,...draftInput,status:'viewed'};
const target=roots[0].child('TW-TEST-D001');
const servers=[];
const auth=getAuth(apps[0]);
const tokens=new Map();
async function signIn(uid){
 const email=uid+'@example.test',password=crypto.randomUUID();
 await auth.createUser({uid,email,password,emailVerified:uid!=='unverified'});
 const response=await fetch('http://'+authHost+'/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({email,password,returnSecureToken:true})
 });
 assert.equal(response.status,200);
 const {idToken}=await response.json();
 assert.equal((await auth.verifyIdToken(idToken,true)).uid,uid);
 tokens.set(uid,idToken);
}
try{
 await Promise.all(['admin','second','sponsor','wrong','unverified','disabled','revoked'].map(signIn));
 await auth.updateUser('disabled',{disabled:true});
 // These rules belong exclusively to the loopback demo namespace.
 const dbUrl=path=>'http://'+host+'/'+path+'.json?ns='+projectId;
 const rules=await fetch(dbUrl('.settings/rules'),{
  method:'PUT',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},
  body:JSON.stringify({rules:{contracts:{'.read':false,'.write':false}}})
 });
 assert.equal(rules.status,200);
 await target.set(JSON.stringify({agreement,invitation:record,requests:{},revisions:{},reviews:{},partnershipStatus:'active'}));
 for(const uid of [null,'sponsor','admin']){
  const url=dbUrl('contracts/TW-TEST-D001')+(uid?'&auth='+encodeURIComponent(tokens.get(uid)):'');
  for(const options of [{method:'GET'},{method:'PUT',body:'"untrusted"'}]){
   const response=await fetch(url,options);
   assert.equal(response.status,401);
   assert.match(await response.text(),/permission denied/i);
  }
 }
 console.log('PASS: demo rules deny direct reads and writes for clients including admins');
 for(const root of roots){
  const router=express();
  router.use(express.json());
  mountContractsRoutes(router,{root,currentRevision:async()=>1,admins:new Set(['admin','second','unverified','disabled','revoked']),
   auth,
   appCheck:{verifyToken:async proof=>assert.equal(proof,'valid')}});
  const server=router.listen(0,'127.0.0.1');
  servers.push(server);
  await once(server,'listening');
 }
 async function post(i,body,uid=i?'second':'admin',path='admin/contracts',proof='valid'){
  const response=await fetch('http://127.0.0.1:'+servers[i].address().port+'/api/'+path,{
   method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(tokens.get(uid)??'invalid'),'X-Firebase-AppCheck':proof},
   body:JSON.stringify(body)});
  assert.match(response.headers.get('cache-control'),/no-store/);
  const json=await response.json();
  assert(!JSON.stringify(json).includes(binding.documentHash));
  return {code:response.status,json};
 }
 const list={operation:'load',input:{}};
 for(const uid of ['unverified','disabled','unknown','wrong']){
  assert.equal((await post(0,list,uid)).code,403);
  console.log('PASS: Auth emulator denied '+uid+' account');
 }
 assert.equal((await post(0,list,'admin','admin/contracts','invalid')).code,403);
 assert.equal((await post(0,list,'revoked')).code,200);
 // Firebase tracks auth_time with one-second precision.
 await new Promise(resolve=>setTimeout(resolve,1100));
 await auth.revokeRefreshTokens('revoked');
 assert.equal((await post(0,list,'revoked')).code,403);
 console.log('PASS: Auth emulator denied previously valid session after revocation');
 const submission={agreementRef:key.agreementRef,token,items:[{category:'duration',description:'Later start'}]};
 const sponsor=uid=>post(0,submission,uid,'sponsor/amendments');
 assert.equal((await sponsor('wrong')).code,403);
 const submitted=await sponsor('sponsor');
 assert.equal(submitted.code,201);
 assert.equal((await sponsor('sponsor')).code,403);
 console.log('PASS: emulator sponsor binding, atomic submission and replay');
 const load={operation:'loadReview',input:key};
 assert.equal((await post(1,load,'sponsor')).code,403);
 const {requestId,items}= (await post(1,load)).json;
 assert.equal(requestId,submitted.json.requestId);
 assert.deepEqual(items,submission.items);
 console.log('PASS: emulator cross-client visibility and role separation');
 async function race(input){
  const responses=await Promise.all([0,1].map(i=>post(i,{operation:'saveReview',input:{...key,requestId,...input}})));
  assert.deepEqual(responses.map(r=>r.code).sort(),[200,403]);
 }
 await race({action:'review',version:0,decisions:[{index:0,decision:'approve',note:''}]});
 console.log('PASS: emulator concurrent review has one winner');
 await race({action:'revise',version:1,draftInput:{...draftInput,duration:{type:'ongoing',start:'2027-03-01'}}});
 const final=JSON.parse((await target.get()).val());
 assert.deepEqual(final.agreement,{...agreement,status:'changes_requested'});
 assert.equal(final.partnershipStatus,'active');
 assert.deepEqual(Object.keys(final.revisions),['2']);
 assert.equal(final.revisions[2].draft.duration.start,'2027-03-01');
 assert.equal(final.revisions[2].draft.signatureEligible,false);
 console.log('PASS: emulator concurrent reservation preserves original and partnership');
}finally{
 for(const server of servers)server.close();
 await Promise.all(apps.map(app=>deleteApp(app)));
}
