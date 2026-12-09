import assert from "node:assert/strict";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getDatabaseWithUrl} from "firebase-admin/database";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {makeFirebaseApplicantTracking} from "./firebase-applicant-tracking.mjs";
const project="demo-wolfpack-2027-rules",url="https://"+project+"-default-rtdb.firebaseio.com";
if(process.env.FIREBASE_DATABASE_EMULATOR_HOST!=="127.0.0.1:19012"||process.env.GCLOUD_PROJECT!==project||process.env.GOOGLE_CLOUD_PROJECT!==project)throw Error("Refusing non-demo environment");
const app=initializeApp({projectId:project,databaseURL:url},"applicant-tracking-test"),db=getDatabaseWithUrl(url,app);
let rules;
try{
 rules=await initializeTestEnvironment({projectId:project,database:{host:"127.0.0.1",port:19012}});
 const source={schemaVersion:2027,type:"personal",packageId:"2027-pack-member",status:"approved",email:"one@example.test",fullName:"Synthetic Applicant",telephone:"private"};
 await db.ref("sponsorshipApplications").set({one:source,two:{...source,email:"two@example.test"}});
 const env={...process.env,PARTNERSHIP_SUBMISSIONS_ENABLED:"true",PARTNERSHIP_EXPECTED_PROJECT_ID:project,FUNCTIONS_EMULATOR:"true",PARTNERSHIP_DATABASE_URL:url,PARTNERSHIP_EXPECTED_APP_ID:"fixture-app",PARTNERSHIP_ALLOWED_ORIGINS:"http://127.0.0.1:8080"};
 const args={env,app,getDatabaseWithUrl,administratorUids:["fixture-admin-2027"],verifyIdToken:async(t,revoked)=>{assert.equal(revoked,true);return {uid:t,email_verified:t!=="unverified"}},verifyAppCheck:async t=>({appId:t==="valid-app"?"fixture-app":"wrong"}),getAuthUser:async uid=>({uid,emailVerified:true,email:uid==="fixture-one"?"one@example.test":"two@example.test"})};
 const service=makeFirebaseApplicantTracking(args),ctx=idToken=>({idToken,appCheckToken:"valid-app"}),admin=ctx("fixture-admin-2027"),one=ctx("fixture-one"),two=ctx("fixture-two");
 assert.throws(()=>makeFirebaseApplicantTracking({...args,env:{...env,PARTNERSHIP_DATABASE_URL:"https://team-wolfpack-app-default-rtdb.europe-west1.firebasedatabase.app"}}));
 const input={applicationId:"one",ownerUid:"fixture-one",identityConfirmed:true,evidenceReference:"SYN-REF",reason:"Manually confirmed identity"};
 const reject=async(p,code)=>assert.rejects(p,e=>e.code===code);
 await reject(service.link(one,input),"UNAUTHORIZED");await reject(service.link(admin,{...input,ownerUid:"fixture-two"}),"IDENTITY_MISMATCH");
 await service.link(admin,input);await service.link(admin,{...input,applicationId:"two",ownerUid:"fixture-two"});
 await reject(service.getOwn(two,{applicationId:"one"}),"NOT_FOUND");await reject(service.getOwn({...one,appCheckToken:"wrong"},{applicationId:"one"}),"UNAUTHORIZED");
 assert.deepEqual((await service.listOwn(one)).map(x=>x.applicationReference),["one"]);assert.deepEqual((await service.listOwn(two)).map(x=>x.applicationReference),["two"]);
 await db.ref("partnership2027Private/agreements/one").set({schemaVersion:2027,applicationId:"one",programme:"personal",packageId:"2027-pack-member",status:"signed",signatureReference:"private"});
 const p=await service.getOwn(one,{applicationId:"one"});assert.equal(p.status,"agreement_signed");assert.deepEqual(Object.keys(p).sort(),["applicationReference","programme","packageId","packageName","status"].sort());
 const ordinary=rules.authenticatedContext("fixture-one").database(url),anon=rules.unauthenticatedContext().database(url),adminClient=rules.authenticatedContext("fixture-admin-2027").database(url);
 for(const client of [ordinary,anon]){await assertFails(client.ref("sponsorshipApplications/one").once("value"));await assertFails(client.ref("partnership2027Private/trackingLinks/one").once("value"));await assertFails(client.ref("partnership2027Private/agreements/one").once("value"))}
 await assertSucceeds(adminClient.ref("partnership2027Private/trackingLinks/one").once("value"));for(const client of [ordinary,anon,adminClient])await assertFails(client.ref("partnership2027Private/trackingLinks/one/ownerUid").set("fixture-two"));
 await service.revoke(admin,{applicationId:"one",expectedRevision:1,reason:"Synthetic consent withdrawal"});await reject(service.getOwn(one,{applicationId:"one"}),"NOT_FOUND");assert.deepEqual(await service.listOwn(one),[]);
 assert.equal((await db.ref("partnership2027Private/trackingLinks/one/audit/r000002/action").once("value")).val(),"revoke");assert.deepEqual((await db.ref("sponsorshipApplications/one").once("value")).val(),source);
 assert.equal((await db.ref("partnership2027PublicRecognition").once("value")).exists(),false);
 console.log("PASS: real demo RTDB tracking links, bounded owner lookup, minimal status, cross-account denial, revocation and audit.");
 console.log("PASS: raw private client reads/writes blocked; original application unchanged. Auth/App Check simulated; no production calls.");
}finally{if(rules)await rules.cleanup();await deleteApp(app)}
