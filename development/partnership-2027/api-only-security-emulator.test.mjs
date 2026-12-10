// Complete synthetic application-to-renewal rehearsal; no live service calls.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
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
import {composePartnershipApi,partnershipApiConfig} from "./firebase-partnership-api.mjs";
import {makeStagingRuntimeHandler} from "./staging-runtime-handler.mjs";
import {exerciseAdminCentre} from "./admin-centre-browser.mjs";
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
 const {makeHttpSubmissionHandler}=await import("./staging-submission-adapter.mjs");
 env=await initializeTestEnvironment({projectId:project,database:{host:"127.0.0.1",port:19012}});
 const guardEnv={...process.env,PARTNERSHIP_API_ENABLED:"true",PARTNERSHIP_SUBMISSIONS_ENABLED:"true",PARTNERSHIP_EXPECTED_PROJECT_ID:project,FUNCTIONS_EMULATOR:"true",PARTNERSHIP_DATABASE_URL:url,PARTNERSHIP_EXPECTED_APP_ID:"synthetic-app",PARTNERSHIP_ALLOWED_ORIGINS:origin};
 assert.ok(stagingConfiguration(guardEnv));
 const expressApp=express();expressApp.use(express.json({limit:"32kb",verify:(req,res,buf)=>{req.rawBody=buf}}));
 let api,browserOrigin=null;
 const submission=makeHttpSubmissionHandler({readConfig:()=>stagingConfiguration(guardEnv),getDb:target=>{assert.equal(target,url);return db},verifyAppCheck:async t=>{if(t!=="synthetic-valid")throw Error("Rejected");return {appId:"synthetic-app"}},readSecret:()=>"synthetic-only-secret-2027-never-deploy"});
 // Deliberately injected demo config; real staging-runtime-index rejects demo projects.
 expressApp.use("/api",makeStagingRuntimeHandler({readConfig:()=>({allowedOrigins:[origin,...(browserOrigin?[browserOrigin]:[])],apiEnabled:!!api,submissionEnabled:true}),makeApi:()=>api,makeSubmission:()=>submission,limit:2000}));
 server=expressApp.listen(0,"127.0.0.1");await once(server,"listening");const endpoint="http://127.0.0.1:"+server.address().port+"/api/submit";
 const body=(p,i)=>({programme:p[0],packageId:p[1],proposedAmountPence:p[2],fullName:"Synthetic applicant "+i,email:"integrated-"+i+"@example.test",location:"Synthetic town",bio:"Synthetic enquiry",businessName:"Synthetic company",businessSector:"Test sector",creatorName:"Synthetic creator",portfolio:"Test platform",contributionType:"combined",contactConsent:true,role:"admin",status:"approved"});
 const send=async(b,token="synthetic-valid")=>{const res=await fetch(endpoint,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json","X-Firebase-AppCheck":token},body:JSON.stringify(b),signal:AbortSignal.timeout(10000)});return {status:res.status,body:await res.json()}};
 for(const [i,p] of packages.entries())assert.equal((await send(body(p,i))).status,201,p[1]);
 assert.equal((await send(body(packages[0],90),"invalid")).status,401);
 assert.equal((await send({...body(packages[0],91),proposedAmountPence:1})).status,400);
 assert.equal((await send(body(packages[0],99))).status,201);
 const admin=env.authenticatedContext("fixture-admin-2027").database(url),member=env.authenticatedContext("fixture-member").database(url);
 const records=(await db.ref("sponsorshipApplications").once("value")).val();assert.equal(Object.keys(records).length,17);
 const anon=env.unauthenticatedContext().database(url);
 for(const c of [admin,member,anon]){
  for(const p of ["sponsorshipApplications","sponsorshipApplicationLimits","partnership2027ApiLimits","partnership2027Private","partnership2027PublicRecognition"])await assertFails(c.ref(p).once("value"));
  await assertFails(c.ref("sponsorshipApplications/"+Object.keys(records)[0]).remove());
  await assertFails(c.ref("sponsorshipApplications/"+Object.keys(records)[0]+"/status").set("approved"));
 }
 await assertSucceeds(admin.ref("legacyCompatibilityFixture").set({status:"synthetic legacy sentinel"}));
 assert.equal((await assertSucceeds(anon.ref("legacyCompatibilityFixture").once("value"))).val().status,"synthetic legacy sentinel");
 await assertFails(member.ref("legacyCompatibilityFixture").set({status:"changed"}));
 let testNow=Date.parse("2027-12-10T12:00:00Z");const accountEmails=new Map(),clock=()=>testNow;
 browserOrigin="http://127.0.0.1:"+server.address().port;
 guardEnv.PARTNERSHIP_ALLOWED_ORIGINS=origin+","+browserOrigin;
 for(const name of ["admin-centre-preview.html","admin-centre-preview.mjs","financial-panel-preview.html","financial-panel-preview.mjs","financial-panel-model.mjs","recognition-panel-preview.html","recognition-panel-preview.mjs","multi-term-preview.html","multi-term-preview.mjs"])expressApp.get("/"+name,(req,res)=>res.sendFile(fileURLToPath(new URL(name,import.meta.url))));
 const args={env:guardEnv,app:firebaseApp,getDatabaseWithUrl,clock,administratorUids:["fixture-admin-2027"],verifyIdToken:async(t,revoked)=>{assert.equal(revoked,true);if(t!=="fixture-admin-2027"&&!accountEmails.has(t))throw Error("Unknown synthetic token");return {uid:t,email_verified:true}},verifyAppCheck:async t=>({appId:t==="synthetic-valid"?"synthetic-app":"wrong"}),getAuthUser:async uid=>({uid,email:accountEmails.get(uid),emailVerified:true})};
 assert.equal(partnershipApiConfig({...guardEnv,PARTNERSHIP_API_ENABLED:"false"}),null);
 api=composePartnershipApi(args);
 const call=async(path,c,b={})=>{
  const headers={Origin:origin,"Content-Type":"application/json","X-Firebase-AppCheck":c.appCheckToken||""};
  if(c.idToken)headers.Authorization="Bearer "+c.idToken;
  const r=await fetch("http://127.0.0.1:"+server.address().port+"/api/v1/"+path,{method:"POST",headers,body:JSON.stringify(b),signal:AbortSignal.timeout(15000)});
  const result=await r.json();if(!result.success)throw Object.assign(Error(result.error),{code:result.error});return result.data;
 };
 const proxy=(prefix,methods)=>Object.fromEntries(Object.entries(methods).map(([name,route])=>[name,(c,b)=>call(prefix+"/"+route,c,b)]));
 const agreements=proxy("agreements",{create:"create",update:"update"}),tracking=proxy("tracking",{link:"link",getOwn:"own",revoke:"revoke"}),finance=proxy("finance",{create:"create",review:"review",summary:"summary"}),recognition=proxy("recognition",{issue:"issue",getPublic:"public",getPrivate:"private",update:"update"}),renewals=proxy("renewals",{preview:"preview",create:"create",update:"update"});
 const ctx=idToken=>({idToken,appCheckToken:"synthetic-valid"}),adminCtx=ctx("fixture-admin-2027"),pub={appCheckToken:"synthetic-valid"};
 for(const make of [makeFirebaseAgreementService,makeFirebaseApplicantTracking,makeFirebaseFinancialService,makeFirebaseRecognitionService,makeFirebaseRenewalService])assert.throws(()=>make({...args,env:{...guardEnv,PARTNERSHIP_DATABASE_URL:"https://team-wolfpack-app-default-rtdb.europe-west1.firebasedatabase.app"}}));
 const reject=(p,code)=>assert.rejects(p,e=>e.code===code);
 const completed=[];let index=0;
 for(const [id,record] of Object.entries(records)){
  // Spread synthetic bulk workflows over virtual minutes; no production limits changed.
  testNow+=60000;
  assert.equal(record.status,"new");assert.equal(record.role,undefined);
  await assertFails(member.ref("sponsorshipApplications/"+id+"/status").set("approved"));
  const declined=record.email==="integrated-99@example.test";
  await call("review/decide",adminCtx,{applicationId:id,expectedRevision:0,expectedStatus:"new",decision:declined?"declined":"approved",reason:"Synthetic audited decision"});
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
 const listed=await call("dashboard/list",adminCtx);assert.equal(listed.items.length,17);assert.equal(listed.nextBefore,null);
 assert.equal(listed.items.some(x=>"email" in x),false);
 const d=await call("dashboard/detail",adminCtx,{applicationId:completed[0].id});
 assert.equal(d.agreement.status,"signed");assert.equal(d.tracking.state,"linked");assert.equal(d.recognition.status,"issued");assert.equal(d.renewal.status,"approved_pending_activation");assert.equal(d.tracking.ownerUid,undefined);
 await reject(call("dashboard/list",ctx(completed[0].owner)),"ADMIN_REQUIRED");
 await reject(call("dashboard/detail",ctx(completed[0].owner),{applicationId:completed[0].id}),"ADMIN_REQUIRED");
 console.log("PASS: administrator dashboard list and detail via HTTP, minimal projections, owner denial.");
 const first=completed.find(x=>x.record.type==="personal"&&x.cash>0),other=completed.find(x=>x.owner!==first.owner);
 assert.equal((await call("tracking/list",ctx(first.owner))).length,1);
 await reject(call("tracking/list",ctx(first.owner),{unexpected:true}),"INVALID_INPUT");
 await reject(call("finance/summary",{idToken:"fixture-admin-2027",appCheckToken:"wrong"},{applicationId:first.id}),"INVALID_APP_CHECK");
 await reject(call("finance/summary",pub,{applicationId:first.id}),"AUTH_REQUIRED");
 await reject(tracking.getOwn(ctx(other.owner),{applicationId:first.id}),"NOT_FOUND");
 await reject(finance.summary(ctx(first.owner),{applicationId:first.id}),"ADMIN_REQUIRED");
 await reject(recognition.getPrivate(ctx(first.owner),{applicationId:first.id}),"ADMIN_REQUIRED");
 await reject(renewals.preview(ctx(first.owner),{applicationId:first.id}),"ADMIN_REQUIRED");
 const ownDetail=await call("account/detail",ctx(first.owner),{applicationId:first.id});
 assert.deepEqual(Object.keys(ownDetail).sort(),["applicationReference","programme","packageId","packageName","status","recognitionRecordStatus","renewalStatus"].sort());
 assert.equal(ownDetail.recognitionRecordStatus,"issued");assert.equal(ownDetail.renewalStatus,"approved_pending_activation");
 await reject(call("account/detail",ctx(other.owner),{applicationId:first.id}),"NOT_FOUND");
 await reject(call("account/detail",pub,{applicationId:first.id}),"AUTH_REQUIRED");
 const refund="refund-"+first.id;
 await finance.create(adminCtx,{applicationId:first.id,id:refund,date:"2027-12-10",amountPence:-1,reference:"SYN-REF-"+first.id,originalTransactionId:first.receipt,reason:"Synthetic refund"});
 await finance.review(adminCtx,{id:refund,expectedRevision:1,action:"verify",reason:"Synthetic refund verified",confirmVerified:true,evidenceReference:"SYN-REF-EVIDENCE"});
 assert.equal(await recognition.getPublic(pub,{applicationId:first.id}),null);
 assert.equal((await finance.summary(adminCtx,{applicationId:first.id})).outstanding,1);
 await tracking.revoke(adminCtx,{applicationId:first.id,expectedRevision:1,reason:"Synthetic withdrawal"});
 await reject(tracking.getOwn(ctx(first.owner),{applicationId:first.id}),"NOT_FOUND");
 await reject(call("account/detail",ctx(first.owner),{applicationId:first.id}),"NOT_FOUND");
 console.log("PASS: owner-only account detail through HTTP, private data excluded, cross-account and revoked access denied.");
 await recognition.update(adminCtx,{applicationId:first.id,expectedRevision:1,action:"revoke",reason:"Synthetic revocation"});
 const privateRoot=(await db.ref("partnership2027Private").once("value")).val();
 for(const path of ["agreements","trackingLinks","recognitions","renewals"]){assert.equal(Object.keys(privateRoot[path]).length,16);await assertFails(member.ref("partnership2027Private/"+path).once("value"));await assertFails(admin.ref("partnership2027Private/"+path+"/test").set({status:"active"}))}
 await assertFails(member.ref("partnership2027Private/financialLedger").once("value"));await assertFails(admin.ref("partnership2027Private/financialLedger/test").set(1));
 assert.equal((await db.ref("partnership2027PublicRecognition").once("value")).exists(),false);
 assert.equal((await db.ref("sponsorshipApplications").once("value")).numChildren(),17);
 for(const x of completed){const a=privateRoot.agreements[x.id];assert.equal(a.status,"signed");assert.equal(a.terms.end,"2027-12-31");assert.equal(privateRoot.renewals[x.id].status,"approved_pending_activation");assert.equal(privateRoot.recognitions[x.id].validUntil,"2027-12-31")}
 assert.equal((await send(body(packages[0],100))).status,201);
 const latest=(await db.ref("sponsorshipApplications").once("value")).val();
 const id=Object.keys(latest).find(k=>latest[k].email==="integrated-100@example.test");
 assert.ok(id);accountEmails.set("synthetic-centre-owner",latest[id].email);
 await reject(call("review/detail",ctx(first.owner),{applicationId:id}),"ADMIN_REQUIRED");
 await exerciseAdminCentre({base:browserOrigin,applicationId:id,ownerUid:"synthetic-centre-owner"});
 const reviewed=await call("review/detail",adminCtx,{applicationId:id});assert.equal(reviewed.status,"approved");assert.equal(reviewed.revision,1);
 assert.equal(reviewed.history.r000001.to,"approved");
 await reject(call("review/decide",adminCtx,{applicationId:id,expectedRevision:0,expectedStatus:"new",decision:"declined",reason:"Synthetic stale decision"}),"REVISION_CONFLICT");
 assert.equal((await call("account/detail",ctx("synthetic-centre-owner"),{applicationId:id})).status,"agreement_signed");
 assert.equal((await db.ref("sponsorshipApplications/"+id+"/email").once("value")).val(),latest[id].email);
 console.log("PASS: durable administrator application review audit, stale decision rejection, private data isolation and restored account-to-agreement status.");
 // Exercise a fresh minute bucket with a non-admin owner; do not change the global limit.
 testNow+=60000;
 let blocked=false;
 for(let i=0;i<45;i++){try{await call("tracking/list",ctx("synthetic-centre-owner"))}catch(e){assert.equal(e.code,"RATE_LIMITED");blocked=true;break}}
 assert.equal(blocked,true);
 const bucket=(await db.ref("partnership2027ApiLimits/current").once("value")).val();
 assert.equal(bucket.total,40);assert.equal(JSON.stringify(bucket).includes("synthetic-centre-owner"),false);
 for(const c of [admin,member,anon]){await assertFails(c.ref("partnership2027ApiLimits").once("value"));await assertFails(c.ref("partnership2027ApiLimits/current").remove());await assertFails(c.ref("partnership2027Private").once("value"))}
 assert.equal((await db.ref("legacyCompatibilityFixture").once("value")).val().status,"synthetic legacy sentinel");
 console.log("PASS: API-only RTDB rules deny raw admin/owner/anonymous reads, status writes and deletes; audited API review still works; legacy sentinel preserved; shared limiter blocks repeated requests.");
 console.log("PASS: all 16 packages through actual loopback HTTP, administrator review, durable signed agreements, owner tracking, verified ledger, recognition and approved renewal offers.");
 console.log("PASS: declined application excluded, cross-account/private access denied, refund suppresses public display, revoked tracking blocked, existing terms unchanged, no public database materialization.");
 console.log("PASS: gated runtime wrapper connected submission and all existing API workflow services through actual loopback HTTP and demo RTDB. Synthetic identity/App Check only; no deployed runtime.");
}finally{if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}if(env)await env.cleanup();await deleteApp(firebaseApp)}
