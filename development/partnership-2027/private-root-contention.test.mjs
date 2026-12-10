// Bounded, isolated contention probe; synthetic data and identity only.
import assert from "node:assert/strict";
import {performance} from "node:perf_hooks";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getDatabaseWithUrl} from "firebase-admin/database";
import {makeFirebaseFinancialService} from "./firebase-financial-repository.mjs";
import {makeFirebaseRecognitionService} from "./firebase-recognition-repository.mjs";
import {makeFirebaseRenewalService} from "./firebase-renewal-repository.mjs";
const project="demo-wolfpack-2027-rules",url="https://"+project+"-default-rtdb.firebaseio.com";
if(process.env.FIREBASE_DATABASE_EMULATOR_HOST!=="127.0.0.1:19012"||process.env.GCLOUD_PROJECT!==project||process.env.GOOGLE_CLOUD_PROJECT!==project)throw Error("Refusing non-demo environment");
const apps=Array.from({length:4},(_,i)=>initializeApp({projectId:project,databaseURL:url},"contention-"+i));
const db=getDatabaseWithUrl(url,apps[0]),base=db.ref("partnership2027Private");
const env={...process.env,PARTNERSHIP_SUBMISSIONS_ENABLED:"true",PARTNERSHIP_EXPECTED_PROJECT_ID:project,FUNCTIONS_EMULATOR:"true",PARTNERSHIP_DATABASE_URL:url,PARTNERSHIP_EXPECTED_APP_ID:"fixture-app",PARTNERSHIP_ALLOWED_ORIGINS:"http://127.0.0.1:8080"};
const ctx={idToken:"admin-token",appCheckToken:"valid-app"},clock=()=>Date.parse("2027-12-10T12:00:00Z");
const services=apps.map(app=>{const args={app,env,clock,getDatabaseWithUrl,administratorUids:["fixture-admin"],verifyIdToken:async(t,r)=>{assert.equal(t,"admin-token");assert.equal(r,true);return {uid:"fixture-admin"}},verifyAppCheck:async t=>{assert.equal(t,"valid-app");return {appId:"fixture-app"}}};return {finance:makeFirebaseFinancialService(args),recognition:makeFirebaseRecognitionService(args),renewal:makeFirebaseRenewalService(args)}});
try{
 assert.equal((await db.ref().once("value")).exists(),false,"Demo database must start empty");
 const agreements={},transactions={};
 for(let i=0;i<36;i++){
  const id="case-"+i;
  agreements[id]={schemaVersion:2027,agreementId:"WP27-"+id,applicationId:id,status:"signed",name:"Synthetic "+i,programme:"personal",packageId:"2027-pack-member",terms:{start:"2027-01-01",end:"2027-12-31",cashPence:1000,inKindPence:0}};
  transactions["seed-"+i]={id:"seed-"+i,applicationId:id,agreementId:"WP27-"+id,date:"2027-01-01",amountPence:1000,reference:"SYN-SEED-"+i,status:"verified",revision:2,createdAt:clock(),createdBy:"fixture-admin",history:{r000001:{action:"create",actor:"fixture-admin",at:clock(),reason:"Synthetic seed"},r000002:{action:"verify",actor:"fixture-admin",at:clock(),reason:"Synthetic seed",evidenceReference:"SYN-SEED-EVIDENCE-"+i}}};
 }
 const seed={agreements,financialLedger:{schemaVersion:1,transactions},testSentinel:{unchanged:true}};
 await base.set(seed);
 const timings=[];const start=performance.now();
 for(let offset=0;offset<36;offset+=6){
  const jobs=Array.from({length:6},(_,j)=>{const i=offset+j,id="case-"+i,svc=services[i%4];return async()=>{
   const began=performance.now();
   if(i%3===0)await svc.finance.create(ctx,{applicationId:id,id:"receipt-"+i,date:"2027-12-10",amountPence:100,reference:"SYN-CONTENTION-"+i,reason:"Synthetic"});
   if(i%3===1)await svc.recognition.issue(ctx,{applicationId:id,confirmEntitlement:true,entitlementReference:"SYN",publicConsent:false,reason:"Synthetic"});
   if(i%3===2)await svc.renewal.create(ctx,{applicationId:id,terms:{packageId:"2027-pack-member",cashPence:1000,inKindPence:0,start:"2028-01-01",end:"2028-12-31",benefits:"Synthetic"},reason:"Synthetic"});
   timings.push(performance.now()-began);
  }});
  const results=await Promise.allSettled(jobs.map(job=>job()));
  assert.equal(results.filter(r=>r.status==="rejected").length,0,results.filter(r=>r.status==="rejected").map(r=>String(r.reason?.code||r.reason)).join(", "));
 }
 const elapsed=performance.now()-start,final=(await base.once("value")).val();
 assert.deepEqual(final.agreements,seed.agreements);assert.deepEqual(final.testSentinel,seed.testSentinel);
 assert.equal(Object.keys(final.financialLedger.transactions).length,48);
 assert.equal(Object.keys(final.recognitions).length,12);assert.equal(Object.keys(final.renewals).length,12);
 for(let i=0;i<36;i++){
  const id="case-"+i;assert.deepEqual(final.financialLedger.transactions["seed-"+i],transactions["seed-"+i]);
  if(i%3===0)assert.equal(final.financialLedger.transactions["receipt-"+i].applicationId,id);
  if(i%3===1)assert.equal(final.recognitions[id].applicationId,id);
  if(i%3===2)assert.equal(final.renewals[id].applicationId,id);
 }
 const sorted=timings.sort((a,b)=>a-b);
 console.log("METRICS:",JSON.stringify({operations:36,concurrency:6,clients:4,elapsedMs:Math.round(elapsed),p50Ms:Math.round(sorted[Math.ceil(sorted.length*.5)-1]),p95Ms:Math.round(sorted[Math.ceil(sorted.length*.95)-1]),maxMs:Math.round(sorted.at(-1)),initialRootBytes:Buffer.byteLength(JSON.stringify(seed)),finalRootBytes:Buffer.byteLength(JSON.stringify(final))}));
 console.log("PASS: mixed financial, recognition and renewal contention; all records and sentinel preserved. Demo-only measurement, not a production capacity guarantee.");
}finally{await Promise.all(apps.map(deleteApp))}
