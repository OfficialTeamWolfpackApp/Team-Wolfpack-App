// Actual Admin SDK persistence against an isolated demo database. App Check is simulated.
import assert from "node:assert/strict";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getDatabaseWithUrl} from "firebase-admin/database";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
const projectId="demo-wolfpack-2027-rules",url="https://"+projectId+"-default-rtdb.firebaseio.com";
if(process.env.FIREBASE_DATABASE_EMULATOR_HOST!=="127.0.0.1:19012"||process.env.GCLOUD_PROJECT!==projectId||process.env.GOOGLE_CLOUD_PROJECT!==projectId)throw Error("Refusing non-demo environment");
const app=initializeApp({projectId,databaseURL:url},"persistence-test");
const db=getDatabaseWithUrl(url,app);
let env;
try{
 const {makeFirebaseSubmissionHandler}=await import("./firebase-submission-candidate.mjs");
 env=await initializeTestEnvironment({projectId,database:{host:"127.0.0.1",port:19012}});
 await env.clearDatabase(); // demo emulator only
 const origin="http://127.0.0.1:8080";
 const handler=makeFirebaseSubmissionHandler({db,allowedOrigins:[origin],expectedAppId:"synthetic-app",verifyAppCheck:async token=>{if(token!=="synthetic-valid")throw Error("Test rejection");return {appId:"synthetic-app"}},readSecret:()=>"synthetic-only-secret-2027-never-deploy"});
 const base={fullName:"Synthetic Applicant",location:"Synthetic town",bio:"Synthetic test",contactConsent:true,businessName:"Synthetic business",businessSector:"Test",creatorName:"Synthetic creator",portfolio:"Test platform",contributionType:"combined",displayName:"Synthetic supporter",role:"admin",status:"approved",createdAt:1};
 const packages=[["business","2027-bronze",7500],["business","2027-silver",15000],["business","2027-fight-kit",30000],["business","2027-gold",50000],["personal","2027-pack-member",1000],["personal","2027-loyal-supporter",2500],["personal","2027-super-supporter",5000],["personal","2027-wolfpack-legend",10000],["creator","2027-creator-connect",2000],["creator","2027-creator-spotlight",5000],["creator","2027-creator-partner",10000],["creator","2027-media-partner",null],["brand","2027-product-partner",5000],["brand","2027-service-partner",10000],["brand","2027-official-brand-partner",25000],["brand","2027-elite-brand-partner",50000]];
 const body=(p,i)=>({...base,programme:p[0],packageId:p[1],proposedAmountPence:p[2],email:"fixture-"+i+"@example.test"});
 const req=(b,patch={})=>handler({origin,method:"POST",contentType:"application/json",bodyBytes:Buffer.byteLength(JSON.stringify(b)),appCheck:"synthetic-valid",body:b,...patch});
 for(const [i,p] of packages.entries())assert.equal((await req(body(p,i))).status,201,p[1]);
 const list=(await db.ref("sponsorshipApplications").once("value")).val();
 assert.equal(Object.keys(list).length,16);
 for(const p of packages){const record=Object.values(list).find(r=>r.packageId===p[1]);assert.ok(record);assert.equal(record.type,p[0]);assert.equal(record.proposedAmountPence??null,p[2]);assert.equal(record.status,"new");assert.equal(record.schemaVersion,2027);assert.equal(record.role,undefined);assert.ok(record.createdAt>1)}
 assert.equal((await req({...body(packages[0],99),proposedAmountPence:1})).status,400);
 assert.equal((await req(body(packages[0],99),{appCheck:"invalid"})).status,401);
 // Same email: 3 successful total, fourth denied, with no extra record.
 const repeat=body(packages[0],100);
 for(let i=0;i<3;i++)assert.equal((await req(repeat)).status,201);
 assert.equal((await req(repeat)).status,429);
 assert.equal((await db.ref("sponsorshipApplications").once("value")).numChildren(),19);
 const id=Object.keys(list)[0];
 const administrator=env.authenticatedContext("fixture-admin-2027").database(url),member=env.authenticatedContext("fixture-member").database(url);
 await assertFails(member.ref("sponsorshipApplications/"+id).once("value"));
 await assertFails(member.ref("sponsorshipApplications/"+id+"/status").set("approved"));
 await assertSucceeds(administrator.ref("sponsorshipApplications/"+id+"/status").set("approved"));
 assert.equal((await db.ref("sponsorshipApplications/"+id+"/status").once("value")).val(),"approved");
 assert.equal((await db.ref("partnership2027PublicRecognition").once("value")).exists(),false);
 console.log("PASS: 16 package records, trusted timestamps/status, rejection, rate limiting and administrator review persisted in demo emulator. App Check simulated; no live calls.");
}finally{if(env)await env.cleanup();await deleteApp(app)}
