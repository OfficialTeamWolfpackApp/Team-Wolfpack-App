// Staging-only server adapter. No deployed endpoint. Identity checks supplied by trusted SDK calls.
import {makeRecognitionService} from "./recognition-service.mjs";
import {stagingConfiguration} from "./staging-guard.mjs";
export function makeFirebaseRecognitionService({env,app,getDatabaseWithUrl,verifyIdToken,verifyAppCheck,administratorUids,clock=Date.now}){
 const config=stagingConfiguration(env);
 if(!config||app?.options?.projectId!==env.PARTNERSHIP_EXPECTED_PROJECT_ID||typeof getDatabaseWithUrl!=="function")throw Error("Staging configuration required");
 const db=getDatabaseWithUrl(config.databaseURL,app);
 if(!Array.isArray(administratorUids)||administratorUids.length<1||administratorUids.some(uid=>typeof uid!=="string"||!uid.trim()||uid.length>128))throw Error("Explicit server administrator allowlist required");
 if(typeof verifyIdToken!=="function"||typeof verifyAppCheck!=="function")throw Error("Trusted verifiers required");
 const allow=new Set(administratorUids);
 return makeRecognitionService({clock,
  verifyAdministrator:async context=>{
   if(typeof context?.idToken!=="string"||!context.idToken||context.idToken.length>8192||typeof context?.appCheckToken!=="string"||!context.appCheckToken||context.appCheckToken.length>8192)return null;
   const app=await verifyAppCheck(context.appCheckToken);
   if(app?.appId!==config.expectedAppId)return null;
   // Caller must bind actual Admin SDK verifyIdToken(token, true), including revocation checks.
   const user=await verifyIdToken(context.idToken,true);
   return user?.uid&&allow.has(user.uid)?user.uid:null;
  },
  verifyPublicApp:async context=>{
   if(typeof context?.appCheckToken!=="string"||!context.appCheckToken||context.appCheckToken.length>8192)return false;
   return (await verifyAppCheck(context.appCheckToken))?.appId===config.expectedAppId;
  },
  readSnapshot:async()=>(await db.ref("partnership2027Private").once("value")).val(),
  readRecognition:async id=>(await db.ref("partnership2027Private/recognitions/"+id).once("value")).val(),
  readAgreement:async id=>(await db.ref("partnership2027Private/agreements/"+id).once("value")).val(),
  readLedger:async()=>(await db.ref("partnership2027Private/financialLedger").once("value")).val(),
  transactRecognition:async(id,mutate)=>{
   const ref=db.ref("partnership2027Private"),keepAlive=()=>{};
   // Keep a subscription while the transaction runs so an existing record is available on the initial callback.
   ref.on("value",keepAlive);
   try{await ref.once("value");const result=await ref.transaction(root=>{const next=mutate(root?.recognitions?.[id],{agreement:root?.agreements?.[id],ledger:root?.financialLedger});if(next===undefined)return undefined;return {...root,recognitions:{...root?.recognitions,[id]:next}}},undefined,false);return {committed:result.committed,value:result.snapshot.val()?.recognitions?.[id]}}finally{ref.off("value",keepAlive)}
  }
 });
}
