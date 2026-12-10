// Actual isolated RTDB persistence with synthetic authentication; no production writes.
import assert from "node:assert/strict";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getDatabaseWithUrl} from "firebase-admin/database";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {makeFirebaseFinancialService} from "./firebase-financial-repository.mjs";
const project="demo-wolfpack-2027-rules",url="https://"+project+"-default-rtdb.firebaseio.com";
if(process.env.FIREBASE_DATABASE_EMULATOR_HOST!=="127.0.0.1:19012"||process.env.GCLOUD_PROJECT!==project||process.env.GOOGLE_CLOUD_PROJECT!==project)throw Error("Refusing non-demo environment");
const app=initializeApp({projectId:project,databaseURL:url},"financial-storage-test"),db=getDatabaseWithUrl(url,app);
let rules;
try{
 rules=await initializeTestEnvironment({projectId:project,database:{host:"127.0.0.1",port:19012}});
 const signed={schemaVersion:2027,agreementId:"WP27-one",applicationId:"one",status:"signed",terms:{cashPence:10000,inKindPence:2500}};
 await db.ref("partnership2027Private/agreements/one").set(signed);
 await db.ref("partnership2027Private/agreements/two").set({...signed,agreementId:"WP27-two",applicationId:"two"});
 const env={...process.env,PARTNERSHIP_SUBMISSIONS_ENABLED:"true",PARTNERSHIP_EXPECTED_PROJECT_ID:project,FUNCTIONS_EMULATOR:"true",PARTNERSHIP_DATABASE_URL:url,PARTNERSHIP_EXPECTED_APP_ID:"fixture-app",PARTNERSHIP_ALLOWED_ORIGINS:"http://127.0.0.1:8080"};
 const args={env,app,getDatabaseWithUrl,administratorUids:["fixture-admin-2027"],verifyIdToken:async(token,revoked)=>{assert.equal(revoked,true);if(token==="admin-token")return {uid:"fixture-admin-2027"};if(token==="member-token")return {uid:"fixture-member"};throw Error("Invalid token")},verifyAppCheck:async token=>{if(token==="valid-app")return {appId:"fixture-app"};throw Error("Invalid app")}};
 assert.throws(()=>makeFirebaseFinancialService({...args,env:{...env,PARTNERSHIP_DATABASE_URL:"https://team-wolfpack-app-default-rtdb.europe-west1.firebasedatabase.app"}}));
 const s=makeFirebaseFinancialService(args),admin={idToken:"admin-token",appCheckToken:"valid-app"},member={idToken:"member-token",appCheckToken:"valid-app"};
 const bad=(p,code)=>assert.rejects(p,e=>e.code===code);
 const input={applicationId:"one",id:"receipt",date:"2027-01-01",amountPence:6000,reference:"SYN-REC",reason:"Synthetic receipt"};
 await bad(s.create(member,input),"UNAUTHORIZED");
 await bad(s.create({...admin,appCheckToken:"invalid"},input),"UNAUTHORIZED");
 const results=await Promise.allSettled([s.create(admin,input),s.create(admin,{...input,applicationId:"two",id:"duplicate",reference:"syn-rec"})]);
 assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
 assert.equal(results.find(r=>r.status==="rejected").reason.code,"DUPLICATE_REFERENCE");
 const receipt=results.find(r=>r.status==="fulfilled").value;
 const review=(id)=>({id,expectedRevision:1,action:"verify",reason:"Synthetic evidence reviewed",confirmVerified:true,evidenceReference:"SYN-EVIDENCE"});
 const revisions=await Promise.allSettled([s.review(admin,review(receipt.id)),s.review(admin,review(receipt.id))]);
 assert.equal(revisions.filter(r=>r.status==="fulfilled").length,1);assert.equal(revisions.find(r=>r.status==="rejected").reason.code,"REVISION_CONFLICT");
 const refund={...input,applicationId:receipt.applicationId,id:"refund",reference:"SYN-REF",amountPence:-2000,originalTransactionId:receipt.id};
 await s.create(admin,refund);
 await bad(s.create(admin,{...refund,id:"excess",reference:"SYN-EXCESS",amountPence:-5000}),"REFUND_LIMIT");
 await s.review(admin,review("refund"));
 const recovered=makeFirebaseFinancialService(args),summary=await recovered.summary(admin,{applicationId:receipt.applicationId});
 assert.equal(summary.received,4000);assert.equal(summary.outstanding,6000);assert.equal(summary.inKindAgreed,2500);
 await bad(recovered.summary(member,{applicationId:receipt.applicationId}),"UNAUTHORIZED");
 const path="partnership2027Private/financialLedger",adminClient=rules.authenticatedContext("fixture-admin-2027").database(url),memberClient=rules.authenticatedContext("fixture-member").database(url),anon=rules.unauthenticatedContext().database(url);
 const stored=(await assertSucceeds(adminClient.ref(path).once("value"))).val();
 assert.equal(stored.transactions[receipt.id].history.r000002.evidenceReference,"SYN-EVIDENCE");
 assert.equal(Object.keys(stored.transactions).length,2);
 for(const client of [memberClient,anon])await assertFails(client.ref(path).once("value"));
 for(const client of [adminClient,memberClient,anon])await assertFails(client.ref(path+"/transactions/"+receipt.id+"/amountPence").set(99999));
 assert.deepEqual((await db.ref("partnership2027Private/agreements/one").once("value")).val(),signed);
 assert.equal((await db.ref("partnership2027PublicRecognition").once("value")).exists(),false);
 const closedRef=db.ref("partnership2027Private/agreements/"+receipt.applicationId),original=(await closedRef.once("value")).val();
 for(const status of ["ended","cancelled"]){
  await closedRef.child("status").set(status);
  await bad(s.create(admin,{...input,applicationId:receipt.applicationId,id:"closed-"+status,reference:"CLOSED-"+status}),"AGREEMENT_NOT_ELIGIBLE");
 }
 await s.create(admin,{...refund,id:"closed-refund",reference:"SYN-CLOSED",amountPence:-1000});
 await s.review(admin,review("closed-refund"));
 assert.equal((await s.summary(admin,{applicationId:receipt.applicationId})).received,3000);
 assert.deepEqual((await closedRef.once("value")).val(),{...original,status:"cancelled"});
 await bad(s.create(admin,{...refund,id:"closed-excess",reference:"SYN-CLOSED-EXCESS",amountPence:-4000}),"REFUND_LIMIT");
 console.log("PASS: closed agreement reconciliation persisted, positive receipts blocked, original terms preserved.");
 console.log("PASS: real demo RTDB financial persistence, concurrent global duplicate/revision protection, refund bounds, outstanding balances and audit recovery.");
 console.log("PASS: non-admin and direct client writes denied; cash/in-kind separate, agreements unchanged. No actual payments or production calls; Auth/App Check simulated.");
}finally{if(rules)await rules.cleanup();await deleteApp(app)}
