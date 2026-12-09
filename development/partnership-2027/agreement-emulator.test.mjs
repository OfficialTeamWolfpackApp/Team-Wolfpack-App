// Actual isolated RTDB persistence with synthetic authentication; no production writes.
import assert from "node:assert/strict";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getDatabaseWithUrl} from "firebase-admin/database";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {makeFirebaseAgreementService} from "./firebase-agreement-repository.mjs";
const project="demo-wolfpack-2027-rules",url="https://"+project+"-default-rtdb.firebaseio.com";
if(process.env.FIREBASE_DATABASE_EMULATOR_HOST!=="127.0.0.1:19012"||process.env.GCLOUD_PROJECT!==project||process.env.GOOGLE_CLOUD_PROJECT!==project)throw Error("Refusing non-demo environment");
const app=initializeApp({projectId:project,databaseURL:url},"agreement-storage-test"),db=getDatabaseWithUrl(url,app);
let rules;
try{
 rules=await initializeTestEnvironment({projectId:project,database:{host:"127.0.0.1",port:19012}});
 const approved={schemaVersion:2027,status:"approved",type:"business",packageId:"2027-bronze",fullName:"Synthetic Sponsor",createdAt:1};
 await db.ref("sponsorshipApplications/fixture-approved").set(approved);
 await db.ref("sponsorshipApplications/fixture-declined").set({...approved,status:"declined"});
 const env={...process.env,PARTNERSHIP_SUBMISSIONS_ENABLED:"true",PARTNERSHIP_EXPECTED_PROJECT_ID:project,FUNCTIONS_EMULATOR:"true",PARTNERSHIP_DATABASE_URL:url,PARTNERSHIP_EXPECTED_APP_ID:"fixture-app",PARTNERSHIP_ALLOWED_ORIGINS:"http://127.0.0.1:8080"};
 const args={env,app,getDatabaseWithUrl,administratorUids:["fixture-admin-2027"],verifyIdToken:async(token,revoked)=>{assert.equal(revoked,true);if(token==="admin-token")return {uid:"fixture-admin-2027"};if(token==="member-token")return {uid:"fixture-member"};throw Error("Invalid token")},verifyAppCheck:async token=>{if(token==="valid-app")return {appId:"fixture-app"};throw Error("Invalid app")}};
 assert.throws(()=>makeFirebaseAgreementService({...args,env:{...env,PARTNERSHIP_DATABASE_URL:"https://team-wolfpack-app-default-rtdb.europe-west1.firebasedatabase.app"}}));
 const service=makeFirebaseAgreementService(args),admin={idToken:"admin-token",appCheckToken:"valid-app"},member={idToken:"member-token",appCheckToken:"valid-app"};
 const input={applicationId:"fixture-approved",terms:{cashPence:7500,inKindPence:0,start:"2027-01-01",end:"2027-12-31",benefits:"Synthetic benefits"},reason:"Draft for review"};
 const reject=async(p,code)=>assert.rejects(p,e=>e.code===code);
 await reject(service.create(member,input),"UNAUTHORIZED");
 await reject(service.create({...admin,appCheckToken:"invalid"},input),"UNAUTHORIZED");
 await reject(service.create(admin,{...input,applicationId:"fixture-declined"}),"APPLICATION_NOT_APPROVED");
 const a=await service.create(admin,input);assert.equal(a.revision,1);assert.equal(a.status,"draft");
 await reject(service.create(admin,input),"AGREEMENT_EXISTS");
 const adminClient=rules.authenticatedContext("fixture-admin-2027").database(url),memberClient=rules.authenticatedContext("fixture-member").database(url),anon=rules.unauthenticatedContext().database(url);
 const path="partnership2027Private/agreements/fixture-approved";
 assert.equal((await assertSucceeds(adminClient.ref(path).once("value"))).val().revision,1);
 for(const client of [memberClient,anon])await assertFails(client.ref(path).once("value"));
 for(const client of [adminClient,memberClient,anon])await assertFails(client.ref(path+"/status").set("signed"));
 const revise=(amount)=>service.update(admin,{applicationId:"fixture-approved",expectedRevision:1,action:"revise",reason:"Adjust proposed terms",terms:{...input.terms,cashPence:amount}});
 const results=await Promise.allSettled([revise(8000),revise(8500)]);assert.equal(results.filter(x=>x.status==="fulfilled").length,1);assert.equal(results.filter(x=>x.status==="rejected")[0].reason.code,"REVISION_CONFLICT");
 const sent=await service.update(admin,{applicationId:"fixture-approved",expectedRevision:2,action:"send",reason:"Sent draft for discussion"});assert.equal(sent.status,"sent");
 await reject(service.update(admin,{applicationId:"fixture-approved",expectedRevision:3,action:"sign",reason:"Manual confirmation",signatureReference:"SYN-SIGN"}),"SIGNATURE_CONFIRMATION_REQUIRED");
 const signed=await service.update(admin,{applicationId:"fixture-approved",expectedRevision:3,action:"sign",reason:"Signed copy manually reviewed",confirmSigned:true,signatureReference:"SYN-SIGN"});
 assert.equal(signed.status,"signed");assert.equal(signed.revision,4);
 // New service instance reads and continues the same persistent record.
 const recovered=makeFirebaseAgreementService(args);const ended=await recovered.update(admin,{applicationId:"fixture-approved",expectedRevision:4,action:"end",reason:"Synthetic term ended"});
 assert.equal(ended.status,"ended");assert.equal(ended.revision,5);
 const stored=(await db.ref(path).once("value")).val();assert.equal(stored.history.r000001.terms.cashPence,7500);assert.equal(stored.history.r000004.signatureReference,"SYN-SIGN");assert.equal(Object.keys(stored.history).length,5);assert.equal(stored.createdBy,"fixture-admin-2027");
 assert.deepEqual((await db.ref("sponsorshipApplications/fixture-approved").once("value")).val(),approved);
 assert.equal((await db.ref("partnership2027Private/agreements/fixture-declined").once("value")).exists(),false);
 assert.equal((await db.ref("partnership2027PublicRecognition").once("value")).exists(),false);
 console.log("PASS: real demo RTDB agreement persistence, concurrent revision protection, audit history, manual signature confirmation and recovery.");
 console.log("PASS: non-admin and direct client writes blocked, original applicant records unchanged, declined applications excluded. Auth/App Check simulated; no production calls.");
}finally{if(rules)await rules.cleanup();await deleteApp(app)}
