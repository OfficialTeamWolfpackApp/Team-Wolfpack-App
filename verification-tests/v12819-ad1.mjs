import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createContractsHandler,firebaseContractsHandler} from '../development/partnership-2027/agreement-contracts-handler.mjs';
import {buildAgreementDraft} from '../development/partnership-2027/agreement-model.mjs';

const key={agreementRef:'TW-AD1',revision:1},id='a'.repeat(32);
const binding={...key,sponsorUid:'private-sponsor',documentHash:'b'.repeat(64)};
const draft={packageId:'2027-elite-brand-partner',duration:{type:'ongoing',start:'2027-01-01'},particulars:{},benefits:[{index:0,schedule:'Monthly'}]};
const original={...buildAgreementDraft({...key,...draft}),...binding,status:'changes_requested'};
const items=['<img src=x>','Keep term','Discuss dates'].map(description=>({category:'benefits',description}));
const request={...binding,requestId:id,schemaVersion:1,status:'submitted',submittedAt:1,items};
let state={agreement:original,requests:{[id]:request},partnershipStatus:'active',reviews:{},revisions:{}};
const handler=createContractsHandler({
 verifyAdministrator:async token=>({role:token==='admin'?'admin':'sponsor',emailVerified:true,uid:'private-reviewer'}),
 list:async()=>[state.agreement],read:async()=>state,
 transact:async(ref,revision,reduce)=>{assert.equal(ref,key.agreementRef);assert.equal(revision,1);return state=reduce(state)}
});
async function invoke(operation,input,token='admin'){
 let status=200,json;
 await handler({method:'POST',headers:{authorization:'Bearer '+token},body:{operation,input}},
  {setHeader(){},status(code){status=code;return this},json(value){json=value}});
 assert.doesNotMatch(JSON.stringify(json),/private-sponsor|private-reviewer|bbbbbbbb/);
 return {status,json};
}
for(const op of ['load','loadDetail','loadReview','loadDraftInput','saveReview']){
 assert.equal((await invoke(op,key,'sponsor')).status,403);
 console.log('PASS: AD1 sponsor denied '+op);
}
const decisions=['approve','reject','discuss'].map((decision,index)=>({decision,index,note:index?'Reason':''}));
const save={...key,version:0,requestId:id,action:'review',decisions};
for(const patch of [{version:1},{requestId:'c'.repeat(32)},{decisions:[]},{decisions:decisions.map(d=>({...d,note:''}))}]){
 assert.equal((await invoke('saveReview',{...save,...patch})).status,403);
 assert.equal(state.requests[id],request);
}
console.log('PASS: AD1 invalid reviews fail atomically');
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.setDefaultTimeout(5000);
 page.on('pageerror',console.error);
 await page.route('https://contracts.test/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  if(path==='/api/admin/contracts'){
   const {operation,input}=req.postDataJSON();
   return route.fulfill(await invoke(operation,input,req.headers().authorization.slice(7)));
  }
  if(/^\/agreement-[a-z-]+\.mjs$/.test(path))return route.fulfill({contentType:'text/javascript',body:await readFile('development/partnership-2027'+path)});
  return route.fulfill({contentType:'text/html',body:'<main></main>'});
 });
 await page.goto('https://contracts.test/');
 await page.evaluate(async()=>{
  const {mountAdminContracts,contractsTransport}=await import('/agreement-admin-contracts.mjs');
  window.control=mountAdminContracts(document.querySelector('main'),contractsTransport(async()=>({token:'admin',proof:'test'})));
 });
 const click=name=>page.getByRole('button',{name,exact:true}).click();
 await click('Open agreement');
 await click('Review requested amendments');
 await page.getByText('<img src=x>').waitFor();
 assert.equal(await page.locator('img').count(),0);
 await click('Save decisions');
 await page.getByText('Confirmation required.').waitFor();
 console.log('PASS: AD1 register, detail, escaped text and confirmation');
 const panel=page.locator('main > section').last();
 for(const d of decisions){
  await panel.locator('select').nth(d.index).selectOption(d.decision);
  await panel.locator('textarea').nth(d.index).fill(d.note);
 }
 await panel.getByRole('checkbox').check();
 await click('Save decisions');
 await page.getByText('Recorded decision · discuss Reason').waitFor();
 assert.equal(await panel.locator('select').count(),1);
 const revise={...key,requestId:id,action:'revise',version:1,draftInput:draft};
 for(const input of [save,revise,{...save,version:1,decisions:decisions.map(d=>({...d,decision:'approve'}))}])
  assert.equal((await invoke('saveReview',input)).status,403);
 console.log('PASS: AD1 stale save, locked decisions and discussion block');
 await panel.locator('select').selectOption('approve');
 await panel.getByRole('checkbox').check();
 await click('Save decisions');
 await click('Prepare revised agreement');
 await panel.getByLabel('schedule',{exact:true}).fill('Weekly');
 await panel.getByRole('checkbox').check();
 await click('Create revised draft');
 await page.getByText(/already reserved/).waitFor();
 assert.deepEqual(state.reviewHistory[id][0].decisions,decisions);
 assert.equal(state.revisions[2].draft.benefits[0].schedule,'Weekly');
 assert.equal(state.revisions[2].draft.signatureEligible,false);
 assert.equal(state.revisions[2].sponsorUid,binding.sponsorUid);
 assert.equal(state.agreement,original);
 assert.equal(state.partnershipStatus,'active');
 assert.equal((await invoke('saveReview',{...revise,version:2})).status,403);
 console.log('PASS: AD1 revision, audit trail, privacy, partnership and replay');
 await page.evaluate(()=>control.dispose());
 assert.equal(await page.locator('main *').count(),0);
 console.log('PASS: AD1 disposal');
}finally{await browser.close()}

let stored=JSON.stringify({...state,requests:{[id]:request},reviews:{},revisions:{}});
const snapshot=()=>({val:()=>stored});
const firebase=firebaseContractsHandler({
 admins:new Set(['allowed']),
 appCheck:{verifyToken:async proof=>assert.equal(proof,'valid')},
 auth:{verifyIdToken:async(token,revoked)=>{
  assert.equal(revoked,true);
  return {uid:token,email_verified:true};
 }},
 root:{child:name=>{
  assert.equal(name,'TW-AD1-D001');
  return {get:snapshot,on(event,fn){fn(snapshot());return fn},off(){},transaction:async update=>{
   const next=update(stored);
   if(next===undefined)return {committed:false};
   stored=next;
   return {committed:true,snapshot:snapshot()};
  }};
 }}
});
for(const [token,proof,expected] of [['allowed','invalid',403],['other','valid',403],['allowed','valid',200],['allowed','valid',403]]){
 let status=200;
 await firebase({method:'POST',headers:{authorization:'Bearer '+token,'x-firebase-appcheck':proof},
  body:{operation:'saveReview',input:save}},{setHeader(){},status(code){status=code;return this},json(){}});
 assert.equal(status,expected);
}
assert.deepEqual(JSON.parse(stored).reviews[id].decisions,decisions);
console.log('PASS: AD1 App Check, admin allowlist, revocation check and transaction replay');
