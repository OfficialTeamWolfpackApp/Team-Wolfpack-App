// Real staging App Check signature + real local HTTP handler + demo RTDB.
// No staging or production database, no deployed Functions endpoint, no token logging.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {once} from "node:events";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getAppCheck} from "firebase-admin/app-check";
import {getDatabaseWithUrl} from "firebase-admin/database";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
const demo="demo-wolfpack-2027-rules",staging="team-wolfpack-2027-staging",appId="1:201454842724:web:b88641ecf40f3cba3f4071",url="https://"+demo+"-default-rtdb.firebaseio.com";
if(process.env.FIREBASE_DATABASE_EMULATOR_HOST!=="127.0.0.1:19012"||process.env.GCLOUD_PROJECT!==demo||process.env.GOOGLE_CLOUD_PROJECT!==demo)throw Error("Refusing non-demo database environment");
let token=process.env.WOLFPACK_STAGING_APP_CHECK_TOKEN||"";delete process.env.WOLFPACK_STAGING_APP_CHECK_TOKEN;
if(!token||token.length>8192||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))throw Error("Missing or malformed staging token");
const require=createRequire(import.meta.url),express=createRequire(require.resolve("firebase-functions"))("express");
const dataApp=initializeApp({projectId:demo,databaseURL:url},"demo-db-genuine-http"),attestationApp=initializeApp({projectId:staging},"staging-token-genuine-http");
const db=getDatabaseWithUrl(url,dataApp),verifier=getAppCheck(attestationApp);
const origin="http://127.0.0.1:8080";
let server,env;
try{
 const {makeHttpSubmissionHandler}=await import("./firebase-submission-candidate.mjs");
 const {stagingConfiguration}=await import("./staging-guard.mjs");
 // The staging token is checked by a distinct, explicitly configured app. Its DB is never accessed.
 const guardEnv={...process.env,PARTNERSHIP_SUBMISSIONS_ENABLED:"true",PARTNERSHIP_EXPECTED_PROJECT_ID:demo,FUNCTIONS_EMULATOR:"true",PARTNERSHIP_DATABASE_URL:url,PARTNERSHIP_EXPECTED_APP_ID:appId,PARTNERSHIP_ALLOWED_ORIGINS:origin};
 assert.ok(stagingConfiguration(guardEnv));assert.equal(stagingConfiguration({...guardEnv,PARTNERSHIP_DATABASE_URL:"https://team-wolfpack-app-default-rtdb.europe-west1.firebasedatabase.app"}),null);
 let claims;try{claims=await verifier.verifyToken(token)}catch{throw Error("Genuine staging token verification failed; request a fresh token")}
 assert.equal(claims.appId,appId,"Token does not belong to expected staging app");
 env=await initializeTestEnvironment({projectId:demo,database:{host:"127.0.0.1",port:19012}});
 assert.equal((await db.ref("sponsorshipApplications").once("value")).exists(),false,"Demo database must start empty");
 let successfulVerifications=0;
 const app=express();app.use(express.json({limit:"32kb",verify:(req,res,buf)=>{req.rawBody=buf}}));
 app.post("/staging-test-only",makeHttpSubmissionHandler({readConfig:()=>stagingConfiguration(guardEnv),getDb:target=>{assert.equal(target,url);return db},verifyAppCheck:async t=>{const c=await verifier.verifyToken(t);if(c.appId===appId)successfulVerifications++;return c},readSecret:()=>"synthetic-only-secret-2027-never-deploy"}));
 server=app.listen(0,"127.0.0.1");await once(server,"listening");const endpoint="http://127.0.0.1:"+server.address().port+"/staging-test-only";
 const packages=[["business","2027-bronze",7500],["business","2027-silver",15000],["business","2027-fight-kit",30000],["business","2027-gold",50000],["personal","2027-pack-member",1000],["personal","2027-loyal-supporter",2500],["personal","2027-super-supporter",5000],["personal","2027-wolfpack-legend",10000],["creator","2027-creator-connect",2000],["creator","2027-creator-spotlight",5000],["creator","2027-creator-partner",10000],["creator","2027-media-partner",null],["brand","2027-product-partner",5000],["brand","2027-service-partner",10000],["brand","2027-official-brand-partner",25000],["brand","2027-elite-brand-partner",50000]];
 const payload=(p,i)=>({programme:p[0],packageId:p[1],proposedAmountPence:p[2],fullName:"Synthetic applicant "+i,email:"token-test-"+i+"@example.test",location:"Synthetic town",bio:"Synthetic enquiry",businessName:"Synthetic business",businessSector:"Test",creatorName:"Synthetic creator",portfolio:"Test platform",contributionType:"combined",contactConsent:true});
 const send=async(p,t=token,from=origin)=>{const headers={Origin:from,"Content-Type":"application/json"};if(t)headers["X-Firebase-AppCheck"]=t;const response=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify(p),signal:AbortSignal.timeout(15000)});return {status:response.status,body:await response.json()}};
 const first=payload(packages[0],0);
 for(const [t,from,status,error] of [["",origin,401,"APP_CHECK_REQUIRED"],["not-a-jwt",origin,401,"INVALID_APP_CHECK"],[token,"https://wrong.example.test",403,"ORIGIN_NOT_ALLOWED"]]){
  const result=await send(first,t,from);assert.equal(result.status,status);assert.equal(result.body.error,error)
 }
 assert.equal((await db.ref("sponsorshipApplications").once("value")).exists(),false);
 for(const [i,p] of packages.entries()){const result=await send(payload(p,i));assert.equal(result.status,201,p[1]);assert.equal(result.body.success,true)}
 assert.equal(successfulVerifications,16);
 const invalid=await send({...first,proposedAmountPence:1});assert.equal(invalid.status,400);
 const repeat=payload(packages[0],100);for(let i=0;i<3;i++)assert.equal((await send(repeat)).status,201);assert.equal((await send(repeat)).status,429);
 const admin=env.authenticatedContext("fixture-admin-2027").database(url),member=env.authenticatedContext("fixture-member").database(url);
 const records=(await assertSucceeds(admin.ref("sponsorshipApplications").once("value"))).val();assert.equal(Object.keys(records).length,19);
 for(const p of packages){const r=Object.values(records).find(x=>x.packageId===p[1]);assert.ok(r);assert.equal(r.status,"new");assert.equal(r.type,p[0]);assert.equal(r.proposedAmountPence??null,p[2]);assert.ok(r.createdAt>1)}
 await assertFails(member.ref("sponsorshipApplications").once("value"));const id=Object.keys(records)[0];await assertFails(member.ref("sponsorshipApplications/"+id+"/status").set("approved"));await assertSucceeds(admin.ref("sponsorshipApplications/"+id+"/status").set("approved"));
 assert.equal((await db.ref("partnership2027Private").once("value")).exists(),false);assert.equal((await db.ref("partnership2027PublicRecognition").once("value")).exists(),false);
 console.log("PASS: genuine staging App Check signature and expected app identity verified in each of 16 HTTP package submissions.");
 console.log("PASS: missing/malformed tokens, unauthorized origin, invalid price and repeated submissions rejected; demo database records and admin permissions verified.");
 console.log("PASS: no production or staging database calls, no deployment. Only genuine staging App Check verification used Google public verification keys.");
}finally{token="";if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}if(env)await env.cleanup();await deleteApp(attestationApp);await deleteApp(dataApp)}
