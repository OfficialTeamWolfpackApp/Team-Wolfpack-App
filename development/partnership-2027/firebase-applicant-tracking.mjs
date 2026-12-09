// Staging-only adapter, no HTTP export. Real SDK bindings required before deployment.
import {makeApplicantTrackingService} from "./applicant-tracking-service.mjs";
import {stagingConfiguration} from "./staging-guard.mjs";
export function makeFirebaseApplicantTracking({env,app,getDatabaseWithUrl,verifyIdToken,verifyAppCheck,getAuthUser,administratorUids,clock=Date.now}){
 const cfg=stagingConfiguration(env);
 if(!cfg||app?.options?.projectId!==env.PARTNERSHIP_EXPECTED_PROJECT_ID||[getDatabaseWithUrl,verifyIdToken,verifyAppCheck,getAuthUser].some(f=>typeof f!=="function"))throw Error("Staging configuration and trusted SDK bindings required");
 if(!Array.isArray(administratorUids)||administratorUids.length<1||administratorUids.some(u=>typeof u!=="string"||!u.trim()||u.length>128))throw Error("Explicit administrator allowlist required");
 const db=getDatabaseWithUrl(cfg.databaseURL,app),admins=new Set(administratorUids),links="partnership2027Private/trackingLinks";
 const read=async p=>(await db.ref(p).once("value")).val();
 return makeApplicantTrackingService({clock,isAdministrator:uid=>admins.has(uid),
  verifyIdentity:async ctx=>{
   if(typeof ctx?.idToken!=="string"||!ctx.idToken||ctx.idToken.length>8192||typeof ctx?.appCheckToken!=="string"||!ctx.appCheckToken||ctx.appCheckToken.length>8192)return null;
   if((await verifyAppCheck(ctx.appCheckToken))?.appId!==cfg.expectedAppId)return null;
   const user=await verifyIdToken(ctx.idToken,true);return {uid:user?.uid,emailVerified:user?.email_verified===true};
  },
  lookupAccount:getAuthUser,readApplication:id=>read("sponsorshipApplications/"+id),readAgreement:id=>read("partnership2027Private/agreements/"+id),
  readLink:id=>read(links+"/"+id),findLinksByOwner:async uid=>{const snap=await db.ref(links).orderByChild("ownerUid").equalTo(uid).limitToFirst(51).once("value");return Object.keys(snap.val()||{})},
  transactLink:async(id,fn)=>{const ref=db.ref(links+"/"+id),keep=()=>{};ref.on("value",keep);try{await ref.once("value");const result=await ref.transaction(fn,undefined,false);return {committed:result.committed,value:result.snapshot.val()}}finally{ref.off("value",keep)}}
 });
}
