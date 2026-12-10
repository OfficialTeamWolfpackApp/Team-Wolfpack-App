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
import {makeStagingRuntimeHandler} from "./staging-runtime-handler.mjs";
import {makeHttpSubmissionHandler} from "./staging-submission-adapter.mjs";
import {stagingConfiguration} from "./staging-guard.mjs";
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
 assert.equal((await db.ref().once("value")).exists(),false);
 const origin="http://127.0.0.1:8080",guardEnv={...process.env,PARTNERSHIP_API_ENABLED:"true",PARTNERSHIP_SUBMISSIONS_ENABLED:"true",PARTNERSHIP_EXPECTED_PROJECT_ID:demo,FUNCTIONS_EMULATOR:"true",PARTNERSHIP_DATABASE_URL:url,PARTNERSHIP_EXPECTED_APP_ID:appId,PARTNERSHIP_ALLOWED_ORIGINS:origin};
 const require=createRequire(import.meta.url),express=createRequire(require.resolve("firebase-functions"))("express");
 const app=express();app.use(express.json({limit:"32kb",verify:(req,res,buf)=>{req.rawBody=buf}}));
 let now=Date.parse("2027-12-10T12:00:00Z");
 const args={env:guardEnv,app:dataApp,getDatabaseWithUrl,verifyIdToken,verifyAppCheck,getAuthUser:lookup.getUser,administratorUids:[admin.uid],clock:()=>now};
 const api=composePartnershipApi(args),submit=makeHttpSubmissionHandler({readConfig:()=>stagingConfiguration(guardEnv),getDb:target=>{assert.equal(target,url);return db},verifyAppCheck,readSecret:()=>"synthetic-local-secret-never-deploy-2027"});
 app.use("/api",makeStagingRuntimeHandler({readConfig:()=>({allowedOrigins:[origin],apiEnabled:true,submissionEnabled:true}),makeApi:()=>api,makeSubmission:()=>submit,limit:120}));server=app.listen(0,"127.0.0.1");await once(server,"listening");
 const call=async(path,c,body={},from=origin)=>{
  const headers={Origin:from,"Content-Type":"application/json"};if(c.idToken)headers.Authorization="Bearer "+c.idToken;if(c.appCheckToken)headers["X-Firebase-AppCheck"]=c.appCheckToken;
  const res=await fetch("http://127.0.0.1:"+server.address().port+"/api/"+(path==="submit"?"submit":"v1/"+path),{method:"POST",headers,body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
  const result=await res.json();return {status:res.status,...result};
 };
 const deny=async(path,c,body,status,error,from)=>{const r=await call(path,c,body,from);assert.equal(r.status,status);assert.equal(r.error,error)};
 let stage="submission";
 const success=async(path,c,body={},status=200)=>{const r=await call(path,c,body);if(r.status!==status||r.success!==true)throw Object.assign(Error("Acceptance step failed"),{code:"STEP_"+path.replaceAll("/","_")+"_"+(r.error||r.status)});return r.data};
 const packages=[["business","2027-bronze",7500],["business","2027-silver",15000],["business","2027-fight-kit",30000],["business","2027-gold",50000],["personal","2027-pack-member",1000],["personal","2027-loyal-supporter",2500],["personal","2027-super-supporter",5000],["personal","2027-wolfpack-legend",10000],["creator","2027-creator-connect",2000],["creator","2027-creator-spotlight",5000],["creator","2027-creator-partner",10000],["creator","2027-media-partner",null],["brand","2027-product-partner",5000],["brand","2027-service-partner",10000],["brand","2027-official-brand-partner",25000],["brand","2027-elite-brand-partner",50000]];
 for(const [i,p] of packages.entries())await success("submit",b,{programme:p[0],packageId:p[1],proposedAmountPence:p[2],fullName:"Synthetic applicant "+i,email:p[1]==="2027-pack-member"?owner.email:"acceptance-"+i+"@example.test",location:"Synthetic town",bio:"Synthetic acceptance",businessName:"Synthetic business",businessSector:"Test",creatorName:"Synthetic creator",portfolio:"Test platform",contributionType:"combined",contactConsent:true},201);
 const list=await success("dashboard/list",a);assert.equal(list.items.length,16);
 const id=list.items.find(x=>x.packageId==="2027-pack-member").id,other=list.items.find(x=>x.id!==id).id;
 console.log("PASS: all 16 package submissions via gated loopback runtime using genuine App Check.");
 await deny("dashboard/list",b,{},403,"ADMIN_REQUIRED");
 await deny("dashboard/list",{...a,idToken:"malformed"}, {},401,"INVALID_IDENTITY");
 await deny("dashboard/list",{...a,appCheckToken:"malformed"}, {},401,"INVALID_APP_CHECK");
 await deny("dashboard/list",{appCheckToken:a.appCheckToken}, {},401,"AUTH_REQUIRED");
 await deny("dashboard/list",a,{},403,"ORIGIN_NOT_ALLOWED","https://unapproved.example.test");
 await success("review/decide",a,{applicationId:id,expectedRevision:0,expectedStatus:"new",decision:"approved",reason:"Synthetic approved review"});
 const terms={cashPence:1000,inKindPence:0,start:"2027-01-01",end:"2027-12-31",benefits:"Synthetic benefits"};
 await success("agreements/create",a,{applicationId:id,terms,reason:"Synthetic draft"});
 await success("agreements/update",a,{applicationId:id,expectedRevision:1,action:"send",reason:"Synthetic offer"});
 await success("agreements/update",a,{applicationId:id,expectedRevision:2,action:"sign",reason:"Synthetic signed review",confirmSigned:true,signatureReference:"SYN-SIGN"});
 const link={applicationId:id,ownerUid:owner.uid,identityConfirmed:true,evidenceReference:"SYN-ID",reason:"Synthetic identity association"};
 await deny("tracking/link",b,link,403,"ADMIN_REQUIRED");
 await success("tracking/link",a,link);
 await deny("account/history",b,{applicationId:other},404,"NOT_FOUND");
 const issue={applicationId:id,confirmEntitlement:true,entitlementReference:"SYN-REVIEW",publicConsent:false,reason:"Synthetic review"};
 await deny("recognition/issue",a,issue,409,"CASH_NOT_SETTLED");
 const pay=async(applicationId,tx,amount,date)=>{
  await success("finance/create",a,{applicationId,id:tx,date,amountPence:amount,reference:"SYN-"+tx,reason:"Synthetic record"});
  await success("finance/review",a,{id:tx,expectedRevision:1,action:"verify",reason:"Synthetic verified",confirmVerified:true,evidenceReference:"SYN-EVIDENCE"});
 };
 await pay(id,"acceptance-receipt",1000,"2027-12-10");
 await success("recognition/issue",a,issue);
 const own=await success("account/history",b,{applicationId:id});assert.equal(own.terms.length,1);assert.equal(own.terms[0].badge.badgeId,"partnership_2027_pack_member");assert.equal(JSON.stringify(own).includes("cashPence"),false);
 await deny("finance/summary",b,{applicationId:id},403,"ADMIN_REQUIRED");
 await success("renewals/create",a,{applicationId:id,terms:{...terms,packageId:"2027-loyal-supporter",cashPence:2500,start:"2028-01-01",end:"2028-12-31"},reason:"Synthetic renewal"});
 for(const [action,expectedRevision] of [["offer",1],["accept",2],["approve",3]])await success("renewals/update",a,{applicationId:id,action,expectedRevision,reason:"Synthetic renewal review",...(action==="accept"?{confirmAccepted:true,acceptanceReference:"SYN-ACCEPT"}:{})});
 const term=await success("terms/activate",a,{sourceAgreementId:id,expectedRenewalRevision:4,confirmSigned:true,signatureReference:"SYN-2028-SIGNED",reason:"Synthetic new term"});
 assert.equal((await success("finance/summary",a,{applicationId:term.applicationId})).received,0);
 now=Date.parse("2028-06-01T12:00:00Z");
 await pay(term.applicationId,"acceptance-successor",2500,"2028-01-01");
 await success("recognition/issue",a,{...issue,applicationId:term.applicationId});
 const successor=await success("account/history",b,{applicationId:id});assert.deepEqual(successor.terms.map(t=>t.status),["expired","current"]);assert.equal(successor.terms[1].badge.badgeId,"partnership_2027_loyal_supporter");
 await success("tracking/revoke",a,{applicationId:id,expectedRevision:1,reason:"Synthetic link revocation"});
 await deny("account/history",b,{applicationId:id},404,"NOT_FOUND");
 assert.deepEqual(await success("tracking/list",b),[]);
 for(const client of [rules.authenticatedContext("fixture-admin-2027").database(url),rules.authenticatedContext("fixture-member").database(url),rules.unauthenticatedContext().database(url)]){
  await assertFails(client.ref("sponsorshipApplications").once("value"));await assertFails(client.ref("sponsorshipApplications/"+id+"/status").set("declined"));
  await assertFails(client.ref("partnership2027Private").once("value"));await assertFails(client.ref("partnership2027ApiLimits/current").remove());
 }
 console.log("PASS: genuine administrator-to-owner full workflow, signed agreement, verified manual receipt, recognition, successor term, separate renewed badge, cross-account denial and link revocation under strict API-only rules.");
 console.log("PASS: staging Auth/App Check reads only; all workflow data in demo RTDB. No deployed cloud runtime, production access or billing.");
}catch(e){
 const code=typeof e?.code==="string"&&/^[a-zA-Z0-9_/-]+$/.test(e.code)?e.code:"ASSERTION_OR_CONFIGURATION";
 console.error("STOPPED: genuine identity test did not complete ("+code+").");process.exitCode=1;
}finally{
 for(const obj of [a,b]){obj.idToken="";obj.appCheckToken=""}access="";
 if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}if(rules)await rules.cleanup();await deleteApp(identityApp);await deleteApp(dataApp)
}
