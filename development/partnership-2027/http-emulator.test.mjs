// Real loopback HTTP + Firebase SDK database emulator. No real App Check token or secret.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {once} from "node:events";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getDatabaseWithUrl} from "firebase-admin/database";
const project="demo-wolfpack-2027-rules",url="https://"+project+"-default-rtdb.firebaseio.com";
if(process.env.FIREBASE_DATABASE_EMULATOR_HOST!=="127.0.0.1:19012"||process.env.GCLOUD_PROJECT!==project||process.env.GOOGLE_CLOUD_PROJECT!==project)throw Error("Refusing non-demo environment");
const require=createRequire(import.meta.url);
const express=createRequire(require.resolve("firebase-functions"))("express");
const firebaseApp=initializeApp({projectId:project,databaseURL:url},"http-test");
const db=getDatabaseWithUrl(url,firebaseApp);
const origin="http://127.0.0.1:8080";
const env={...process.env};
let server;
try{
 const {submitPartnershipApplication2027,makeHttpSubmissionHandler}=await import("./firebase-submission-candidate.mjs");
 const {stagingConfiguration}=await import("./staging-guard.mjs");
 const app=express();
 app.use(express.json({limit:"32kb",verify:(req,res,buf)=>{req.rawBody=buf}}));
 // Actual production-shaped wrapper; only rejection paths are tested here.
 app.all("/actual",submitPartnershipApplication2027);
 // Local-only positive path; this route is never exported or deployed.
 app.all("/simulated",makeHttpSubmissionHandler({
  readConfig:()=>stagingConfiguration(process.env),
  getDb:target=>{assert.equal(target,url);return db},
  verifyAppCheck:async token=>{if(token!=="synthetic-valid")throw Error("Rejected");return {appId:"synthetic-app"}},
  readSecret:()=>"synthetic-only-secret-2027-never-deploy"
 }));
 server=app.listen(0,"127.0.0.1");await once(server,"listening");
 const endpoint="http://127.0.0.1:"+server.address().port;
 const body={programme:"personal",packageId:"2027-pack-member",packageLabel:"Pack Member",contributionBasis:"annual contribution",proposedAmountPence:1000,fullName:"Synthetic HTTP",location:"Test",email:"http@example.test",telephone:"",website:"",businessName:"",businessSector:"",displayName:"Synthetic supporter",socialHandle:"",creatorName:"",portfolio:"",contributionType:"",preferredStart:"",bio:"Synthetic HTTP application",message:"",contactConsent:true};
 const send=(path,patch={})=>fetch(endpoint+path,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json","X-Firebase-AppCheck":"synthetic-valid"},body:JSON.stringify(body),signal:AbortSignal.timeout(10000),...patch});
 const expect=async(response,status,error)=>{assert.equal(response.status,status);const data=await response.json();assert.equal(data.success,status===201);if(error)assert.equal(data.error,error);return data};
 process.env.PARTNERSHIP_SUBMISSIONS_ENABLED="false";
 await expect(await send("/actual"),503,"NOT_ENABLED");
 Object.assign(process.env,{PARTNERSHIP_SUBMISSIONS_ENABLED:"true",PARTNERSHIP_EXPECTED_PROJECT_ID:project,FUNCTIONS_EMULATOR:"true",PARTNERSHIP_DATABASE_URL:url,PARTNERSHIP_EXPECTED_APP_ID:"synthetic-app",PARTNERSHIP_ALLOWED_ORIGINS:origin});
 await expect(await send("/actual",{headers:{Origin:"https://wrong.example.test","Content-Type":"application/json"}}),403,"ORIGIN_NOT_ALLOWED");
 const preflight=await send("/actual",{method:"OPTIONS",body:undefined,headers:{Origin:origin,"Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"content-type,x-firebase-appcheck"}});
 assert.equal(preflight.status,204);assert.equal(preflight.headers.get("access-control-allow-origin"),origin);assert.match(preflight.headers.get("access-control-allow-headers"),/X-Firebase-AppCheck/i);
 await expect(await send("/actual",{headers:{Origin:origin,"Content-Type":"application/json"}}),401,"APP_CHECK_REQUIRED");
 // Malformed token must be rejected by real Admin SDK before any certificate lookup.
 await expect(await send("/actual",{headers:{Origin:origin,"Content-Type":"application/json","X-Firebase-AppCheck":"not-a-jwt"}}),401,"INVALID_APP_CHECK");
 await expect(await send("/simulated",{body:JSON.stringify({...body,proposedAmountPence:1})}),400,"INVALID_AMOUNT");
 await expect(await send("/simulated",{body:JSON.stringify({...body,bio:"x".repeat(17000)})}),413,"BODY_TOO_LARGE");
 const good=await send("/simulated");assert.equal(good.headers.get("access-control-allow-origin"),origin);assert.equal(good.headers.get("cache-control"),"no-store");await expect(good,201);
 const records=(await db.ref("sponsorshipApplications").once("value")).val();
 assert.equal(Object.keys(records).length,1);assert.equal(Object.values(records)[0].status,"new");assert.equal(Object.values(records)[0].packageId,"2027-pack-member");
 process.env.PARTNERSHIP_DATABASE_URL="https://team-wolfpack-app-default-rtdb.europe-west1.firebasedatabase.app";
 await expect(await send("/actual"),503,"NOT_ENABLED");
 console.log("PASS: actual HTTP wrapper, CORS, missing/malformed App Check rejection, validation, synthetic success and production guard. Genuine valid App Check token remains untested.");
}finally{
 if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
 for(const k of Object.keys(process.env))if(!(k in env))delete process.env[k];Object.assign(process.env,env);
 await deleteApp(firebaseApp)
}
