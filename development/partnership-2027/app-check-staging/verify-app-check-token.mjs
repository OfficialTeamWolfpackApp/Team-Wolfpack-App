// Staging-only cryptographic verification. Read token from stdin; never echo or log it.
import assert from "node:assert/strict";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getAppCheck} from "firebase-admin/app-check";
const projectId="team-wolfpack-2027-staging";
const expectedAppId="1:201454842724:web:b88641ecf40f3cba3f4071";
if([process.env.GCLOUD_PROJECT,process.env.GOOGLE_CLOUD_PROJECT].some(p=>p&&p!==projectId)){
 console.error("STOP: another Google Cloud project is set in this environment.");process.exit(1)
}
const app=initializeApp({projectId},"staging-app-check-verifier");
try{
 const verifier=getAppCheck(app);
 let rejected=false;try{await verifier.verifyToken("not-a-jwt")}catch{rejected=true}
 assert.equal(rejected,true,"Malformed token unexpectedly accepted");
 let token="";for await(const chunk of process.stdin){token+=chunk.toString("utf8");if(token.length>8192)throw Error("Token too large")}
 token=token.trim();if(!token)throw Error("No token provided");
 const claims=await verifier.verifyToken(token);token="";
 assert.equal(claims.appId,expectedAppId,"Unexpected staging app ID");
 console.log("PASS: genuine App Check signature verified for expected staging app.");
 console.log("PASS: malformed token rejected. No database or production calls performed.");
}catch(e){console.error("STOP: verification failed ("+(typeof e?.code==="string"&&/^[a-z0-9_/-]+$/i.test(e.code)?e.code:"verification-error")+"). No token printed.");process.exitCode=1}
finally{await deleteApp(app)}
