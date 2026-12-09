// Staging candidate, no deployed endpoint. All dependencies supplied by trusted backend.
import {validateApplication} from "./application-validation.mjs";
export function makeSubmissionHandler({allowedOrigins,expectedAppId,verifyAppCheck,reserveSubmission,saveApplication,enabled=false}){
 const reply=(status,error)=>({status,body:error?{success:false,error}:{success:true}});
 return async req=>{
  if(!enabled||!expectedAppId||!Array.isArray(allowedOrigins)||!allowedOrigins.length)return reply(503,"NOT_ENABLED");
  if(!allowedOrigins.includes(req.origin))return reply(403,"ORIGIN_NOT_ALLOWED");
  if(req.method==="OPTIONS")return {status:204,body:null};
  if(req.method!=="POST")return reply(405,"METHOD_NOT_ALLOWED");
  if(req.contentType.split(";")[0].trim().toLowerCase()!=="application/json")return reply(415,"UNSUPPORTED_CONTENT_TYPE");
  if(!Number.isSafeInteger(req.bodyBytes)||req.bodyBytes<1||req.bodyBytes>16384)return reply(413,"BODY_TOO_LARGE");
  if(typeof req.appCheck!=="string"||req.appCheck.length<1||req.appCheck.length>8192)return reply(401,"APP_CHECK_REQUIRED");
  let claims;try{claims=await verifyAppCheck(req.appCheck)}catch{return reply(401,"INVALID_APP_CHECK")}
  if(claims?.appId!==expectedAppId)return reply(401,"INVALID_APP_CHECK");
  if(req.body?.websiteTrap)return reply(400,"INVALID_FIELDS");
  const validated=validateApplication(req.body);
  if(!validated.ok)return reply(400,validated.error);
  try{
   if(!await reserveSubmission(validated.record.email))return reply(429,"RATE_LIMITED");
   await saveApplication(validated.record);
   return reply(201);
  }catch{return reply(503,"SUBMISSION_UNAVAILABLE");}
 };
}
