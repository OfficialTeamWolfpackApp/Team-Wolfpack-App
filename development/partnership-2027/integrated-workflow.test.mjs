// Isolated end-to-end rehearsal: loopback HTTP, real emulator DB, manual local drafts.
// The test does not deploy a function, process money, or issue badges.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {once} from "node:events";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getDatabaseWithUrl} from "firebase-admin/database";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {agreement,transaction,validateLedger,summary,figures,renewalAlert} from "./ledger.mjs";
import {recognitionDraft,RECOGNITION} from "./recognition.mjs";
const project="demo-wolfpack-2027-rules",url="https://"+project+"-default-rtdb.firebaseio.com";
if(process.env.FIREBASE_DATABASE_EMULATOR_HOST!=="127.0.0.1:19012"||process.env.GCLOUD_PROJECT!==project||process.env.GOOGLE_CLOUD_PROJECT!==project)throw Error("Refusing non-demo environment");
const require=createRequire(import.meta.url);
const express=createRequire(require.resolve("firebase-functions"))("express");
const firebaseApp=initializeApp({projectId:project,databaseURL:url},"integrated-rehearsal"),db=getDatabaseWithUrl(url,firebaseApp);
let server,env;
const origin="http://127.0.0.1:8080";
const packages=[["business","2027-bronze",7500],["business","2027-silver",15000],["business","2027-fight-kit",30000],["business","2027-gold",50000],["personal","2027-pack-member",1000],["personal","2027-loyal-supporter",2500],["personal","2027-super-supporter",5000],["personal","2027-wolfpack-legend",10000],["creator","2027-creator-connect",2000],["creator","2027-creator-spotlight",5000],["creator","2027-creator-partner",10000],["creator","2027-media-partner",null],["brand","2027-product-partner",5000],["brand","2027-service-partner",10000],["brand","2027-official-brand-partner",25000],["brand","2027-elite-brand-partner",50000]];
try{
 const {makeHttpSubmissionHandler}=await import("./firebase-submission-candidate.mjs");
 env=await initializeTestEnvironment({projectId:project,database:{host:"127.0.0.1",port:19012}});
 const expressApp=express();expressApp.use(express.json({limit:"32kb",verify:(req,res,buf)=>{req.rawBody=buf}}));
 expressApp.post("/local-test-only",makeHttpSubmissionHandler({readConfig:()=>({databaseURL:url,expectedAppId:"synthetic-app",allowedOrigins:[origin]}),getDb:target=>{assert.equal(target,url);return db},verifyAppCheck:async t=>{if(t!=="synthetic-valid")throw Error("Rejected");return {appId:"synthetic-app"}},readSecret:()=>"synthetic-only-secret-2027-never-deploy"}));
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
 const agreements=[],transactions=[],drafts=[];let expectedCash=0,expectedInKind=0,expectedReceived=0;
 for(const [id,record] of Object.entries(records)){
  assert.equal(record.status,"new");assert.equal(record.role,undefined);assert.ok(record.createdAt>1);
  await assertFails(member.ref("sponsorshipApplications/"+id+"/status").set("approved"));
  if(record.email==="integrated-99@example.test"){await assertSucceeds(admin.ref("sponsorshipApplications/"+id+"/status").set("declined"));continue}
  await assertSucceeds(admin.ref("sponsorshipApplications/"+id+"/status").set("approved"));
  const updated=(await admin.ref("sponsorshipApplications/"+id).once("value")).val();assert.equal(updated.status,"approved");
  // This is a manual rehearsal of agreed terms, not automatic approval-to-signing or a persistent agreement.
  const proposed=updated.proposedAmountPence??0,cash=updated.type==="brand"?0:proposed,kind=updated.type==="brand"?proposed:0;
  const a=agreement({id:"SYN-"+id,name:updated.fullName,programme:updated.type,packageId:updated.packageId,cashPence:cash,inKindPence:kind,start:"2027-01-01",end:"2027-12-31",agreementStatus:"signed",renewalStatus:"not_contacted"});agreements.push(a);expectedCash+=cash;expectedInKind+=kind;
  if(cash>0){const paid=Math.floor(cash/2);transactions.push(transaction({id:"TX-"+id,agreementId:a.id,date:"2027-03-01",reference:"REF-"+id,amountPence:paid,status:"verified"}));expectedReceived+=paid}
  assert.throws(()=>recognitionDraft({agreementReference:a.id,certificateReference:"CERT-"+id,name:a.name,programme:a.programme,packageId:a.packageId,start:a.start,end:a.end,agreementVerified:false,publicConsent:false}));
  const consent=updated.type==="personal";
  const d=recognitionDraft({agreementReference:a.id,certificateReference:"CERT-"+id,name:a.name,programme:a.programme,packageId:a.packageId,start:a.start,end:a.end,agreementVerified:true,publicConsent:consent,displayName:consent?"Synthetic approved display":""});
  assert.equal(d.draft.status,"draft");assert.equal(d.draft.badgeId,RECOGNITION.find(r=>r.packageId===a.packageId).badgeId);assert.equal(d.publicProfileProposal!==null,consent);if(consent){assert.equal(d.publicProfileProposal.status,"draft");assert.ok(!("email" in d.publicProfileProposal));assert.ok(!("agreementReference" in d.publicProfileProposal))}
  drafts.push(d);assert.equal(renewalAlert(a,"2027-12-10"),"Due within 30 days");
 }
 assert.equal(agreements.length,16);assert.equal(drafts.length,16);assert.equal(drafts.filter(d=>d.publicProfileProposal).length,4);
 const ledger=validateLedger(JSON.parse(JSON.stringify({schemaVersion:1,agreements,transactions})));
 const totals=summary(ledger,"2027-12-10");assert.equal(totals.signed,16);assert.equal(totals.cashAgreed,expectedCash);assert.equal(totals.inKindAgreed,expectedInKind);assert.equal(totals.cashReceived,expectedReceived);assert.equal(totals.outstanding,expectedCash-expectedReceived);assert.equal(totals.due,16);
 assert.ok(ledger.agreements.every(a=>figures(a,ledger.transactions,"2027-12-10").outstanding===a.cashPence-Math.floor(a.cashPence/2)));
 const approved=(await db.ref("sponsorshipApplications").once("value")).val();assert.equal(Object.values(approved).filter(r=>r.status==="approved").length,16);assert.equal(Object.values(approved).filter(r=>r.status==="declined").length,1);
 // Direct client writes to proposed private or public paths remain blocked. Local drafts are not persisted.
 await assertFails(admin.ref("partnership2027Private/agreements/test").set({status:"signed"}));
 await assertFails(admin.ref("partnership2027PublicRecognition/test").set({status:"issued"}));
 assert.equal((await db.ref("partnership2027Private").once("value")).exists(),false);
 assert.equal((await db.ref("partnership2027PublicRecognition").once("value")).exists(),false);
 console.log("PASS: 16 package applications through loopback HTTP, actual demo database storage, administrator approval and one declined application excluded.");
 console.log("PASS: 16 manual synthetic agreement/recognition drafts, ledger totals, public-consent privacy and renewal dates.");
 console.log("PASS: private/public writes denied; no awards, payments, production data or actual messaging. App Check simulated in this integration.");
}finally{if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}if(env)await env.cleanup();await deleteApp(firebaseApp)}
