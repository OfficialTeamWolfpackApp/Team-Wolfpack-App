// Staging-only server adapter. No deployed endpoint. Identity checks supplied by trusted SDK calls.
import {makeRenewalService} from "./renewal-service.mjs";
import {stagingConfiguration} from "./staging-guard.mjs";
export function makeFirebaseRenewalService({env,app,getDatabaseWithUrl,verifyIdToken,verifyAppCheck,administratorUids,clock=Date.now}){
 const config=stagingConfiguration(env);
 if(!config||app?.options?.projectId!==env.PARTNERSHIP_EXPECTED_PROJECT_ID||typeof getDatabaseWithUrl!=="function")throw Error("Staging configuration required");
 const db=getDatabaseWithUrl(config.databaseURL,app);
 if(!Array.isArray(administratorUids)||administratorUids.length<1||administratorUids.some(uid=>typeof uid!=="string"||!uid.trim()||uid.length>128))throw Error("Explicit server administrator allowlist required");
 if(typeof verifyIdToken!=="function"||typeof verifyAppCheck!=="function")throw Error("Trusted verifiers required");
 const allow=new Set(administratorUids);
 return makeRenewalService({clock,
  verifyAdministrator:async context=>{
   if(typeof context?.idToken!=="string"||!context.idToken||context.idToken.length>8192||typeof context?.appCheckToken!=="string"||!context.appCheckToken||context.appCheckToken.length>8192)return null;
   const app=await verifyAppCheck(context.appCheckToken);
   if(app?.appId!==config.expectedAppId)return null;
   // Caller must bind actual Admin SDK verifyIdToken(token, true), including revocation checks.
   const user=await verifyIdToken(context.idToken,true);
   return user?.uid&&allow.has(user.uid)?user.uid:null;
  },
  readAgreement:async id=>(await db.ref("partnership2027Private/agreements/"+id).once("value")).val(),
  readRenewal:async id=>(await db.ref("partnership2027Private/renewals/"+id).once("value")).val(),
  transactRenewal:async(id,mutate)=>{
   const ref=db.ref("partnership2027Private"),keepAlive=()=>{};
   // Keep a subscription while the transaction runs so an existing record is available on the initial callback.
   ref.on("value",keepAlive);
   try{await ref.once("value");const result=await ref.transaction(root=>{const next=mutate(root?.renewals?.[id],{agreement:root?.agreements?.[id]});if(next===undefined)return undefined;return {...root,renewals:{...root?.renewals,[id]:next}}},undefined,false);return {committed:result.committed,value:result.snapshot.val()?.renewals?.[id]}}finally{ref.off("value",keepAlive)}
  }
 });
}
