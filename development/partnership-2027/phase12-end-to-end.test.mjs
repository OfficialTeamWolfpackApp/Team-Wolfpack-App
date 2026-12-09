// Complete synthetic application-to-renewal rehearsal; no live service calls.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {once} from "node:events";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getDatabaseWithUrl} from "firebase-admin/database";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {RECOGNITION} from "./recognition.mjs";
import {makeFirebaseAgreementService} from "./firebase-agreement-repository.mjs";
import {makeFirebaseApplicantTracking} from "./firebase-applicant-tracking.mjs";
import {makeFirebaseFinancialService} from "./firebase-financial-repository.mjs";
import {makeFirebaseRecognitionService} from "./firebase-recognition-repository.mjs";
import {makeFirebaseRenewalService} from "./firebase-renewal-repository.mjs";
import {stagingConfiguration} from "./staging-guard.mjs";
const project="demo-wolfpack-2027-rules",url="https://"+project+"-default-rtdb.firebaseio.com";
if(process.env.FIREBASE_DATABASE_EMULATOR_HOST!=="127.0.0.1:19012"||process.env.GCLOUD_PROJECT!==project||process.env.GOOGLE_CLOUD_PROJECT!==project)throw Error("Refusing non-demo environment");
const require=createRequire(import.meta.url);
const express=createRequire(require.resolve("firebase-functions"))("express");
const firebaseApp=initializeApp({projectId:project,databaseURL:url},"phase12-final"),db=getDatabaseWithUrl(url,firebaseApp);
let server,env;
const origin="http://127.0.0.1:8080";
const packages=[["business","2027-bronze",7500],["business","2027-silver",15000],["business","2027-fight-kit",30000],["business","2027-gold",50000],["personal","2027-pack-member",1000],["personal","2027-loyal-supporter",2500],["personal","2027-super-supporter",5000],["personal","2027-wolfpack-legend",10000],["creator","2027-creator-connect",2000],["creator","2027-creator-spotlight",5000],["creator","2027-creator-partner",10000],["creator","2027-media-partner",null],["brand","2027-product-partner",5000],["brand","2027-service-partner",10000],["brand","2027-official-brand-partner",25000],["brand","2027-elite-brand-partner",50000]];
try{
 const {makeHttpSubmissionHandler}=await import("./firebase-submission-candidate.mjs");
 env=await initializeTestEnvironment({projectId:project,database:{host:"127.0.0.1",port:19012}});
 const guardEnv={...process.env,PARTNERSHIP_SUBMISSIONS_ENABLED:"true",PARTNERSHIP_EXPECTED_PROJECT_ID:project,FUNCTIONS_EMULATOR:"true",PARTNERSHIP_DATABASE_URL:url,PARTNERSHIP_EXPECTED_APP_ID:"synthetic-app",PARTNERSHIP_ALLOWED_ORIGINS:origin};
 assert.ok(stagingConfiguration(guardEnv));
 const expressApp=express();expressApp.use(express.json({limit:"32kb",verify:(req,res,buf)=>{req.rawBody=buf}}));
 expressApp.post("/local-test-only",makeHttpSubmissionHandler({readConfig:()=>stagingConfiguration(guardEnv),getDb:target=>{assert.equal(target,url);return db},verifyAppCheck:async t=>{if(t!=="synthetic-valid")throw Error("Rejected");return {appId:"synthetic-app"}},readSecret:()=>"synthetic-only-secret-2027-never-deploy"}));
 server=expressApp.listen(0,"127.0.0.1");await once(server,"listening");const endpoint="http://127.0.0.1:"+server.address().port+"/local-test-only";
 const body=(p,i)=>({programme:p[0],packageId:p[1],proposedAmountPence:p[2],fullName:"Synthetic applicant "+i,email:"integrated-"+i+"@example.test",location:"Synthetic town",bio:"Synthetic enquiry",businessName:"Synthetic company",businessSector:"Test sector",creatorName:"Synthetic creator",portfolio:"Test platform",contributionType:"combined",contactConsent:true,role:"admin",status:"approved"});
 const send=async(b,token="synthetic-valid")=>{const res=await fetch(endpoint,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json","X-Firebase-AppCheck":token},body:JSON.stringify(b),signal:AbortSignal.timeout(10000)});return {status:res.status,body:await res.json()}};
 for(const [i,p] of packages.entries())assert.equal((await send(body(p,i))).status,201,p[1]);
 assert.equal((await send(body(packages[0],90),"invalid")).status,401);
 assert.equal((await send({...body(packages[0],91),proposedAmountPence:1})).status,400);
 assert.equal((await send(body(packages[0],99))).status,201);
 const admin=env.authenticatedContext("fixture-admin-2027").database(url),member=env.authenticatedContext("fixture-member").database(url);
 const records=(await assertSucceeds(admin.ref("sponsorshipApplications").once("value"))).val();assert.equal(Object.keys(records).length,17);
 await assertFails(member.ref("sponsorshipApplications").once("value"));
 const accountEmails=new Map(),clock=()=>Date.parse("2027-12-10T12:00:00Z");
 const args={env:guardEnv,app:firebaseApp,getDatabaseWithUrl,clock,administratorUids:["fixture-admin-2027"],verifyIdToken:async(t,revoked)=>{assert.equal(revoked,true);if(t!=="fixture-admin-2027"&&!accountEmails.has(t))throw Error("Unknown synthetic token");return {uid:t,email_verified:true}},verifyAppCheck:async t=>({appId:t==="synthetic-valid"?"synthetic-app":"wrong"}),getAuthUser:async uid=>({uid,email:accountEmails.get(uid),emailVerified:true})};
 const agreements=makeFirebaseAgreementService(args),tracking=makeFirebaseApplicantTracking(args),finance=makeFirebaseFinancialService(args),recognition=makeFirebaseRecognitionService(args),renewals=makeFirebaseRenewalService(args);
 const ctx=idToken=>({idToken,appCheckToken:"synthetic-valid"}),adminCtx=ctx("fixture-admin-2027"),pub={appCheckToken:"synthetic-valid"};
 for(const make of [makeFirebaseAgreementService,makeFirebaseApplicantTracking,makeFirebaseFinancialService,makeFirebaseRecognitionService,makeFirebaseRenewalService])assert.throws(()=>make({...args,env:{...guardEnv,PARTNERSHIP_DATABASE_URL:"https://team-wolfpack-app-default-rtdb.europe-west1.firebasedatabase.app"}}));
 const reject=(p,code)=>assert.rejects(p,e=>e.code===code);
 const completed=[];let index=0;
 for(const [id,record] of Object.entries(records)){
  assert.equal(record.status,"new");assert.equal(record.role,undefined);
  await assertFails(member.ref("sponsorshipApplications/"+id+"/status").set("approved"));
  const declined=record.email==="integrated-99@example.test";
  await assertSucceeds(admin.ref("sponsorshipApplications/"+id+"/status").set(declined?"declined":"approved"));
  const total=record.proposedAmountPence??0,cash=record.type==="brand"?0:total,kind=record.type==="brand"?total:0;
  const terms={cashPence:cash,inKindPence:kind,start:"2027-01-01",end:"2027-12-31",benefits:"Synthetic agreed benefits"};
  const create={applicationId:id,terms,reason:"Synthetic agreement"};
  if(declined){await reject(agreements.create(adminCtx,create),"APPLICATION_NOT_APPROVED");continue}
  const owner="synthetic-owner-"+index++,ownerCtx=ctx(owner);accountEmails.set(owner,record.email);
  await agreements.create(adminCtx,create);
  await agreements.update(adminCtx,{applicationId:id,expectedRevision:1,action:"send",reason:"Synthetic offer"});
  await agreements.update(adminCtx,{applicationId:id,expectedRevision:2,action:"sign",reason:"Synthetic signed copy verified",confirmSigned:true,signatureReference:"SYN-SIGN-"+id});
  await tracking.link(adminCtx,{applicationId:id,ownerUid:owner,identityConfirmed:true,evidenceReference:"SYN-ID-"+id,reason:"Synthetic confirmed identity"});
  const own=await tracking.getOwn(ownerCtx,{applicationId:id});assert.equal(own.status,"agreement_signed");assert.deepEqual(Object.keys(own).sort(),["applicationReference","programme","packageId","packageName","status"].sort());
  const issue={applicationId:id,confirmEntitlement:true,entitlementReference:"SYN-ENT-"+id,publicConsent:record.type==="personal",reason:"Synthetic entitlement review",...(record.type==="personal"?{displayName:"Synthetic approved display",consentReference:"SYN-CONSENT-"+id}:{})};
  const review=tid=>finance.review(adminCtx,{id:tid,expectedRevision:1,action:"verify",reason:"Synthetic evidence checked",confirmVerified:true,evidenceReference:"SYN-EVIDENCE-"+tid});
  const receipt="receipt-"+id;
  if(cash>0){
   await reject(recognition.issue(adminCtx,issue),"CASH_NOT_SETTLED");
   await finance.create(adminCtx,{applicationId:id,id:receipt,date:"2027-03-01",amountPence:cash,reference:"SYN-REC-"+id,reason:"Synthetic payment"});
   assert.equal((await finance.summary(adminCtx,{applicationId:id})).outstanding,cash);
   await review(receipt);
  }
  const summary=await finance.summary(adminCtx,{applicationId:id});assert.equal(summary.outstanding,0);assert.equal(summary.received,cash);assert.equal(summary.inKindAgreed,kind);
  const certificate=await recognition.issue(adminCtx,issue);assert.equal(certificate.badgeId,RECOGNITION.find(r=>r.packageId===record.packageId).badgeId);
  const published=await recognition.getPublic(pub,{applicationId:id});
  if(record.type==="personal")assert.deepEqual(Object.keys(published).sort(),["displayName","badgeId","packageName","programme","validFrom","validUntil"].sort());else assert.equal(published,null);
  const renewal=await renewals.preview(adminCtx,{applicationId:id});assert.equal(renewal.days,21);
  await renewals.create(adminCtx,{applicationId:id,terms:{...terms,packageId:record.packageId,start:"2028-01-01",end:"2028-12-31"},reason:"Synthetic renewal draft"});
  const change=(action,expectedRevision,extra={})=>renewals.update(adminCtx,{applicationId:id,action,expectedRevision,reason:"Synthetic renewal review",...extra});
  await change("offer",1);await change("accept",2,{confirmAccepted:true,acceptanceReference:"SYN-ACCEPT-"+id});
  assert.equal((await change("approve",3)).status,"approved_pending_activation");
  completed.push({id,owner,cash,kind,receipt,record});
 }
 assert.equal(completed.length,16);
 const first=completed.find(x=>x.record.type==="personal"&&x.cash>0),other=completed.find(x=>x.owner!==first.owner);
 await reject(tracking.getOwn(ctx(other.owner),{applicationId:first.id}),"NOT_FOUND");
 await reject(finance.summary(ctx(first.owner),{applicationId:first.id}),"UNAUTHORIZED");
 await reject(recognition.getPrivate(ctx(first.owner),{applicationId:first.id}),"UNAUTHORIZED");
 await reject(renewals.preview(ctx(first.owner),{applicationId:first.id}),"UNAUTHORIZED");
 const refund="refund-"+first.id;
 await finance.create(adminCtx,{applicationId:first.id,id:refund,date:"2027-12-10",amountPence:-1,reference:"SYN-REF-"+first.id,originalTransactionId:first.receipt,reason:"Synthetic refund"});
 await finance.review(adminCtx,{id:refund,expectedRevision:1,action:"verify",reason:"Synthetic refund verified",confirmVerified:true,evidenceReference:"SYN-REF-EVIDENCE"});
 assert.equal(await recognition.getPublic(pub,{applicationId:first.id}),null);
 assert.equal((await finance.summary(adminCtx,{applicationId:first.id})).outstanding,1);
 await tracking.revoke(adminCtx,{applicationId:first.id,expectedRevision:1,reason:"Synthetic withdrawal"});
 await reject(tracking.getOwn(ctx(first.owner),{applicationId:first.id}),"NOT_FOUND");
 await recognition.update(adminCtx,{applicationId:first.id,expectedRevision:1,action:"revoke",reason:"Synthetic revocation"});
 const privateRoot=(await db.ref("partnership2027Private").once("value")).val();
 for(const path of ["agreements","trackingLinks","recognitions","renewals"]){assert.equal(Object.keys(privateRoot[path]).length,16);await assertFails(member.ref("partnership2027Private/"+path).once("value"));await assertFails(admin.ref("partnership2027Private/"+path+"/test").set({status:"active"}))}
 await assertFails(member.ref("partnership2027Private/financialLedger").once("value"));await assertFails(admin.ref("partnership2027Private/financialLedger/test").set(1));
 assert.equal((await db.ref("partnership2027PublicRecognition").once("value")).exists(),false);
 assert.equal((await db.ref("sponsorshipApplications").once("value")).numChildren(),17);
 for(const x of completed){const a=privateRoot.agreements[x.id];assert.equal(a.status,"signed");assert.equal(a.terms.end,"2027-12-31");assert.equal(privateRoot.renewals[x.id].status,"approved_pending_activation");assert.equal(privateRoot.recognitions[x.id].validUntil,"2027-12-31")}
 console.log("PASS: all 16 packages through actual loopback HTTP, administrator review, durable signed agreements, owner tracking, verified ledger, recognition and approved renewal offers.");
 console.log("PASS: declined application excluded, cross-account/private access denied, refund suppresses public display, revoked tracking blocked, existing terms unchanged, no public database materialization.");
 console.log("PASS: all six server candidates integrated in demo RTDB; synthetic identity/App Check; no live deployment, actual payments, awards, messages or renewal activation.");
}finally{if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}if(env)await env.cleanup();await deleteApp(firebaseApp)}
