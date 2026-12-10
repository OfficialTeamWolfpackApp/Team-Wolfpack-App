// Staging composition only. No onRequest export, no deployed function.
import {makeApiRateLimiter} from "./api-rate-limit.mjs";
import {makeSupporterHistoryService} from "./supporter-history-service.mjs";
import {makeApplicationReviewService} from "./application-review-service.mjs";
import {makeMultiTermService} from "./multi-term-service.mjs";
import {makeProfileRecognitionService} from "./profile-recognition-service.mjs";
import {makeAccountService} from "./account-service.mjs";
import {makeDashboardService} from "./dashboard-service.mjs";
import {getAuth} from "firebase-admin/auth";
import {getAppCheck} from "firebase-admin/app-check";
import {getDatabaseWithUrl} from "firebase-admin/database";
import {stagingConfiguration} from "./staging-guard.mjs";
import {makePartnershipApi} from "./partnership-api.mjs";
import {makeFirebaseAgreementService} from "./firebase-agreement-repository.mjs";
import {makeFirebaseApplicantTracking} from "./firebase-applicant-tracking.mjs";
import {makeFirebaseFinancialService} from "./firebase-financial-repository.mjs";
import {makeFirebaseRecognitionService} from "./firebase-recognition-repository.mjs";
import {makeFirebaseRenewalService} from "./firebase-renewal-repository.mjs";
export function partnershipApiConfig(env){
 if(env.PARTNERSHIP_API_ENABLED!=="true")return null;
 const config=stagingConfiguration(env);
 if(!config)return null;
 const expected=env.PARTNERSHIP_EXPECTED_PROJECT_ID;
 if(expected!=="team-wolfpack-2027-staging"&&!(expected==="demo-wolfpack-2027-rules"&&env.FUNCTIONS_EMULATOR==="true"&&env.FIREBASE_DATABASE_EMULATOR_HOST==="127.0.0.1:19012"))return null;
 return config;
}
// Explicit SDK app, environment and allowlist supplied by trusted server startup only.
export function makeFirebasePartnershipApi({env,app,administratorUids}){
 const config=partnershipApiConfig(env);
 if(!config||app?.options?.projectId!==env.PARTNERSHIP_EXPECTED_PROJECT_ID)throw Error("Staging API disabled or project mismatch");
 const auth=getAuth(app),check=getAppCheck(app);
 const verifyIdToken=(t)=>auth.verifyIdToken(t,true),verifyAppCheck=t=>check.verifyToken(t);
 return composePartnershipApi({env,app,administratorUids,getDatabaseWithUrl,verifyIdToken,verifyAppCheck,getAuthUser:uid=>auth.getUser(uid)});
}
// Local tests supply synthetic identity only; no deployed code uses this injection.
export function composePartnershipApi(args){
 const config=partnershipApiConfig(args.env);
 if(!config||args.app?.options?.projectId!==args.env.PARTNERSHIP_EXPECTED_PROJECT_ID)throw Error("Staging API disabled or project mismatch");
 const db=args.getDatabaseWithUrl(config.databaseURL,args.app),read=async p=>(await db.ref(p).once("value")).val(),base="partnership2027Private/";
 const admins=new Set(args.administratorUids);
 const dashboard=makeDashboardService({
  verifyAdministrator:async ctx=>{if((await args.verifyAppCheck(ctx.appCheckToken))?.appId!==config.expectedAppId)return null;const u=await args.verifyIdToken(ctx.idToken,true);return u?.email_verified===true&&admins.has(u.uid)?u.uid:null},
  listApplications:async(before,limit)=>{let q=db.ref("sponsorshipApplications").orderByKey();if(before!==null)q=q.endAt(before);const snap=await q.limitToLast(limit+1).once("value"),rows=[];snap.forEach(child=>{if(child.key!==before)rows.push({id:child.key,value:child.val()})});return rows.reverse().slice(0,limit)},
  readApplication:id=>read("sponsorshipApplications/"+id),readAgreement:id=>read(base+"agreements/"+id),readTracking:id=>read(base+"trackingLinks/"+id),readRecognition:id=>read(base+"recognitions/"+id),readRenewal:id=>read(base+"renewals/"+id)
 });
 const tracking=makeFirebaseApplicantTracking(args);
 const account=makeAccountService({getOwn:(ctx,input)=>tracking.getOwn(ctx,input),readRecognition:id=>read(base+"recognitions/"+id),readRenewal:id=>read(base+"renewals/"+id)});
 const profile=makeProfileRecognitionService({readSnapshot:()=>read("partnership2027Private"),getOwn:(ctx,input)=>tracking.getOwn(ctx,input),readRecognition:id=>read(base+"recognitions/"+id),readAgreement:id=>read(base+"agreements/"+id),readLedger:()=>read(base+"financialLedger"),clock:args.clock||Date.now});
 const terms=makeMultiTermService({verifyAdministrator:async ctx=>{if((await args.verifyAppCheck(ctx.appCheckToken))?.appId!==config.expectedAppId)return null;const u=await args.verifyIdToken(ctx.idToken,true);return u?.email_verified===true&&admins.has(u.uid)?u.uid:null},
  readChain:id=>read(base+"termChains/"+id),readAgreement:id=>read(base+"agreements/"+id),clock:args.clock||Date.now,
  transactPrivate:async fn=>{const ref=db.ref("partnership2027Private"),keep=()=>{};ref.on("value",keep);try{await ref.once("value");const result=await ref.transaction(fn,undefined,false);return {committed:result.committed,value:result.snapshot.val()}}finally{ref.off("value",keep)}}
 });
 const review=makeApplicationReviewService({verifyAdministrator:async ctx=>{if((await args.verifyAppCheck(ctx.appCheckToken))?.appId!==config.expectedAppId)return null;const u=await args.verifyIdToken(ctx.idToken,true);return u?.email_verified===true&&admins.has(u.uid)?u.uid:null},
  readApplication:id=>read("sponsorshipApplications/"+id),clock:args.clock||Date.now,
  transactApplication:async(id,fn)=>{const ref=db.ref("sponsorshipApplications/"+id),keep=()=>{};ref.on("value",keep);try{await ref.once("value");const result=await ref.transaction(fn,undefined,false);return {committed:result.committed,value:result.snapshot.val()}}finally{ref.off("value",keep)}}
 });
 const history=makeSupporterHistoryService({readSnapshot:()=>read("partnership2027Private"),getOwn:(ctx,input)=>tracking.getOwn(ctx,input),readChain:id=>read(base+"termChains/"+id),readAgreement:id=>read(base+"agreements/"+id),readRecognition:id=>read(base+"recognitions/"+id),readRenewal:id=>read(base+"renewals/"+id),readLedger:()=>read(base+"financialLedger"),clock:args.clock||Date.now});
 const services={history,review,terms,profile,account,dashboard,agreements:makeFirebaseAgreementService(args),tracking,finance:makeFirebaseFinancialService(args),recognition:makeFirebaseRecognitionService(args),renewals:makeFirebaseRenewalService(args)};
 const reserveRequest=makeApiRateLimiter({clock:args.clock||Date.now,transact:async(fn)=>{const ref=db.ref("partnership2027ApiLimits/current"),keep=()=>{};ref.on("value",keep);try{await ref.once("value");const result=await ref.transaction(fn,undefined,false);return {committed:result.committed}}finally{ref.off("value",keep)}}});
 return makePartnershipApi({reserveRequest,readConfig:()=>{const current=partnershipApiConfig(args.env);return current&&JSON.stringify(current)===JSON.stringify(config)?current:null},services,verifyIdToken:args.verifyIdToken,verifyAppCheck:args.verifyAppCheck,administratorUids:args.administratorUids});
}
