// Actual staging Auth/App Check verification, all application data only in demo RTDB.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {once} from "node:events";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getAuth} from "firebase-admin/auth";
import {getAppCheck} from "firebase-admin/app-check";
import {getDatabaseWithUrl} from "firebase-admin/database";
import {initializeTestEnvironment,assertFails} from "@firebase/rules-unit-testing";
import {makeStagingAuthLookup} from "./staging-auth-lookup.mjs";
import {composePartnershipApi} from "./firebase-partnership-api.mjs";
const demo="demo-wolfpack-2027-rules",staging="team-wolfpack-2027-staging",appId="1:201454842724:web:b88641ecf40f3cba3f4071",url="https://"+demo+"-default-rtdb.firebaseio.com";
if(process.env.FIREBASE_DATABASE_EMULATOR_HOST!=="127.0.0.1:19012"||process.env.GCLOUD_PROJECT!==demo||process.env.GOOGLE_CLOUD_PROJECT!==demo||process.env.FIREBASE_AUTH_EMULATOR_HOST)throw Error("Incorrect isolated environment");
const take=name=>{const value=process.env[name];delete process.env[name];if(!value)throw Error("Missing local private credential");return value};
const bundle=name=>{let b;try{b=JSON.parse(take(name))}catch{throw Error("Invalid private test bundle")};for(const k of ["idToken","appCheckToken"])if(typeof b[k]!=="string"||b[k].length>8192||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(b[k]))throw Error("Malformed private bundle");return b};
const a=bundle("WOLFPACK_TEST_ADMIN_BUNDLE"),b=bundle("WOLFPACK_TEST_OWNER_BUNDLE");
let access=take("WOLFPACK_TEST_GOOGLE_ACCESS");
const credential={getAccessToken:async()=>({access_token:access,expires_in:300})};
const dataApp=initializeApp({projectId:demo,databaseURL:url},"genuine-auth-demo"),identityApp=initializeApp({projectId:staging,credential},"genuine-auth-staging");
const auth=getAuth(identityApp),check=getAppCheck(identityApp),db=getDatabaseWithUrl(url,dataApp);
let rules,server;
try{
 // Verify signatures separately first, then explicitly look up the current staging account with quota attribution.
 const verifySignature=t=>auth.verifyIdToken(t,false);
 const [signedA,signedB]=await Promise.all([verifySignature(a.idToken),verifySignature(b.idToken)]);
 assert.ok(signedA.email_verified&&signedB.email_verified);assert.notEqual(signedA.uid,signedB.uid);
 console.log("PASS: two genuine Firebase ID token signatures and verified-email claims.");
 const lookup=makeStagingAuthLookup({verifySignature,readAccessToken:()=>access});
 const verifyIdToken=lookup.verifyIdToken;
 const verifyAppCheck=t=>check.verifyToken(t);
 const [appA,appB]=await Promise.all([verifyAppCheck(a.appCheckToken),verifyAppCheck(b.appCheckToken)]);
 assert.equal(appA.appId,appId);assert.equal(appB.appId,appId);
 console.log("PASS: both genuine App Check tokens match the staging app.");
 const [admin,owner]=await Promise.all([verifyIdToken(a.idToken,true),verifyIdToken(b.idToken,true)]);
 assert.equal(appA.appId,appId);assert.equal(appB.appId,appId);
 assert.ok(admin.email_verified&&owner.email_verified&&admin.email&&owner.email);
 assert.notEqual(admin.uid,owner.uid,"Use two different controlled staging accounts");
 console.log("PASS: two genuine verified staging identities and expected App Check app; live staging account lookup and revocation/disabled-user checks completed.");
 rules=await initializeTestEnvironment({projectId:demo,database:{host:"127.0.0.1",port:19012}});
 const source=(email)=>({schemaVersion:2027,status:"approved",type:"personal",packageId:"2027-pack-member",fullName:"Synthetic test applicant",email,createdAt:1});
 // The verified test email is used only to check owner association in this isolated database.
 await db.ref("sponsorshipApplications/one").set(source(owner.email));
 await db.ref("sponsorshipApplications/two").set(source(admin.email));
 const origin="http://127.0.0.1:8080",guardEnv={...process.env,PARTNERSHIP_API_ENABLED:"true",PARTNERSHIP_SUBMISSIONS_ENABLED:"true",PARTNERSHIP_EXPECTED_PROJECT_ID:demo,FUNCTIONS_EMULATOR:"true",PARTNERSHIP_DATABASE_URL:url,PARTNERSHIP_EXPECTED_APP_ID:appId,PARTNERSHIP_ALLOWED_ORIGINS:origin};
 const require=createRequire(import.meta.url),express=createRequire(require.resolve("firebase-functions"))("express");
 const app=express();app.use(express.json({limit:"32kb",verify:(req,res,buf)=>{req.rawBody=buf}}));
 const args={env:guardEnv,app:dataApp,getDatabaseWithUrl,verifyIdToken,verifyAppCheck,getAuthUser:lookup.getUser,administratorUids:[admin.uid],clock:()=>Date.parse("2027-03-01T12:00:00Z")};
 app.use("/api",composePartnershipApi(args));server=app.listen(0,"127.0.0.1");await once(server,"listening");
 const call=async(path,c,body={},from=origin)=>{
  const headers={Origin:from,"Content-Type":"application/json"};if(c.idToken)headers.Authorization="Bearer "+c.idToken;if(c.appCheckToken)headers["X-Firebase-AppCheck"]=c.appCheckToken;
  const res=await fetch("http://127.0.0.1:"+server.address().port+"/api/v1/"+path,{method:"POST",headers,body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
  const result=await res.json();return {status:res.status,...result};
 };
 const deny=async(path,c,body,status,error,from)=>{const r=await call(path,c,body,from);assert.equal(r.status,status);assert.equal(r.error,error)};
 assert.equal((await call("dashboard/list",a)).data.items.length,2);
 await deny("dashboard/list",b,{},403,"ADMIN_REQUIRED");
 await deny("dashboard/list",{...a,idToken:"malformed"}, {},401,"INVALID_IDENTITY");
 await deny("dashboard/list",{...a,appCheckToken:"malformed"}, {},401,"INVALID_APP_CHECK");
 await deny("dashboard/list",{appCheckToken:a.appCheckToken}, {},401,"AUTH_REQUIRED");
 await deny("dashboard/list",a,{},403,"ORIGIN_NOT_ALLOWED","https://unapproved.example.test");
 const link={applicationId:"one",ownerUid:owner.uid,identityConfirmed:true,evidenceReference:"SYN-ID",reason:"Synthetic identity association"};
 await deny("tracking/link",b,link,403,"ADMIN_REQUIRED");
 assert.equal((await call("tracking/link",a,link)).status,200);
 assert.equal((await call("tracking/link",a,{...link,applicationId:"two",ownerUid:admin.uid})).status,200);
 const own=await call("account/detail",b,{applicationId:"one"});assert.equal(own.status,200);assert.equal(own.data.applicationReference,"one");assert.equal(own.data.email,undefined);
 await deny("account/detail",b,{applicationId:"two"},404,"NOT_FOUND");
 assert.equal((await call("tracking/revoke",a,{applicationId:"one",expectedRevision:1,reason:"Synthetic link revocation"})).status,200);
 await deny("account/detail",b,{applicationId:"one"},404,"NOT_FOUND");
 assert.deepEqual((await call("tracking/list",b)).data,[]);
 const member=rules.authenticatedContext("fixture-member").database(url);await assertFails(member.ref("partnership2027Private").once("value"));
 console.log("PASS: genuine verified identities and App Check through actual loopback API, admin allowlist, owner isolation, malformed/missing token rejection, origin gate and tracking revocation.");
 console.log("PASS: only staging Auth account reads and public token verification; application persistence isolated to demo RTDB. No production calls, real payments, messages or deployment.");
}catch(e){
 const code=typeof e?.code==="string"&&/^[a-zA-Z0-9_/-]+$/.test(e.code)?e.code:"ASSERTION_OR_CONFIGURATION";
 console.error("STOPPED: genuine identity test did not complete ("+code+").");process.exitCode=1;
}finally{
 for(const obj of [a,b]){obj.idToken="";obj.appCheckToken=""}access="";
 if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}if(rules)await rules.cleanup();await deleteApp(identityApp);await deleteApp(dataApp)
}
