// Shared submission adapter for the separate staging runtime; no function export here.
import {ServerValue} from "firebase-admin/database";
import {createHmac} from "node:crypto";
import {makeSubmissionHandler} from "./submission-handler.mjs";
// The real HTTP export always uses the actual verifier. Tests inject dependencies only into a local server.
export function makeHttpSubmissionHandler({readConfig,getDb,verifyAppCheck,readSecret}){
 return async(req,res)=>{
 const config=readConfig();
 const origin=req.get("Origin")||"";
 res.set("Cache-Control","no-store");res.set("Vary","Origin");
 if(!config){res.status(503).json({success:false,error:"NOT_ENABLED"});return}
 const {databaseURL,expectedAppId,allowedOrigins}=config;
 if(allowedOrigins.includes(origin)){res.set("Access-Control-Allow-Origin",origin);res.set("Access-Control-Allow-Methods","POST, OPTIONS");res.set("Access-Control-Allow-Headers","Content-Type, X-Firebase-AppCheck");}
 const db=getDb(databaseURL);
 const handler=makeFirebaseSubmissionHandler({db,allowedOrigins,expectedAppId,verifyAppCheck,readSecret});
 const out=await handler({origin,method:req.method,contentType:req.get("Content-Type")||"",bodyBytes:req.rawBody?.length??0,appCheck:req.get("X-Firebase-AppCheck")||"",body:req.body});
 if(out.status===204){res.status(204).end();return}res.status(out.status).json(out.body);
 };
}

// Dependency injection is server-side only; the HTTP export still verifies real App Check.
export function makeFirebaseSubmissionHandler({db,allowedOrigins,expectedAppId,verifyAppCheck,readSecret}){
 return makeSubmissionHandler({enabled:true,allowedOrigins,expectedAppId,verifyAppCheck,
  reserveSubmission:async email=>{
   const secret=readSecret();if(!secret||secret.length<32)throw Error("Rate limit secret unavailable");
   const key=createHmac("sha256",secret).update(email.trim().toLowerCase()).digest("hex");
   const hour=Math.floor(Date.now()/3600000);
   // Private, bounded, one-hour bucket: at most 40 project submissions and 3 per email.
   const result=await db.ref("sponsorshipApplicationLimits/partnership2027").transaction(current=>{
    const state=current?.hour===hour?current:{hour,total:0,emails:{}};
    if(!Number.isSafeInteger(state.total)||state.total>=40)return;
    const count=state.emails?.[key]||0;if(!Number.isSafeInteger(count)||count>=3)return;
    return {hour,expiresAt:(hour+1)*3600000,total:state.total+1,emails:{...(state.emails||{}),[key]:count+1}};
   },undefined,false);
   return result.committed;
  },
  saveApplication:async record=>{await db.ref("sponsorshipApplications").push({...record,createdAt:ServerValue.TIMESTAMP})}
 });
}
