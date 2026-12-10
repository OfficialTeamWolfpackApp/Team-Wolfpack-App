// Transport boundary for the isolated 2027 server candidates. No deployed export.
const routes={
 "/v1/account/history":["owner","history","history"],
 "/v1/review/detail":["admin","review","detail"],
 "/v1/review/decide":["admin","review","decide"],
 "/v1/terms/activate":["admin","terms","activate"],
 "/v1/terms/list":["admin","terms","list"],
 "/v1/profile/badge":["owner","profile","badge"],
 "/v1/account/detail":["owner","account","detail"],
 "/v1/dashboard/list":["admin","dashboard","list"],
 "/v1/dashboard/detail":["admin","dashboard","detail"],
 "/v1/agreements/create":["admin","agreements","create"],
 "/v1/agreements/update":["admin","agreements","update"],
 "/v1/tracking/link":["admin","tracking","link"],
 "/v1/tracking/revoke":["admin","tracking","revoke"],
 "/v1/tracking/own":["owner","tracking","getOwn"],
 "/v1/tracking/list":["owner","tracking","listOwn"],
 "/v1/finance/create":["admin","finance","create"],
 "/v1/finance/review":["admin","finance","review"],
 "/v1/finance/summary":["admin","finance","summary"],
 "/v1/recognition/issue":["admin","recognition","issue"],
 "/v1/recognition/update":["admin","recognition","update"],
 "/v1/recognition/private":["admin","recognition","getPrivate"],
 "/v1/recognition/public":["public","recognition","getPublic"],
 "/v1/renewals/preview":["admin","renewals","preview"],
 "/v1/renewals/create":["admin","renewals","create"],
 "/v1/renewals/update":["admin","renewals","update"]
};
export const API_ROUTES=Object.freeze(Object.keys(routes));
const known={
 UNAUTHORIZED:401,NOT_FOUND:404,AGREEMENT_NOT_FOUND:404,APPLICATION_NOT_FOUND:404,
 INVALID_INPUT:400,INVALID_FIELDS:400,INVALID_ID:400,INVALID_DATE:400,INVALID_TERMS:400,INVALID_APPLICATION_PACKAGE:400,INVALID_REFUND:400,
 SIGNATURE_CONFIRMATION_REQUIRED:400,IDENTITY_CONFIRMATION_REQUIRED:400,CONFIRMATION_REQUIRED:400,ACCEPTANCE_REQUIRED:400,ANNUAL_TERM_REQUIRED:400,OVERLAPPING_OR_PAST_TERM:400,
 RENEWAL_NOT_APPROVED:409,RENEWAL_ALREADY_ACTIVATED:409,CHAIN_CAPACITY:409,APPLICATION_NOT_APPROVED:409,AGREEMENT_NOT_ELIGIBLE:409,NOT_ELIGIBLE:409,CASH_NOT_SETTLED:409,IDENTITY_MISMATCH:409,AGREEMENT_EXISTS:409,LINK_ALREADY_EXISTS:409,LINK_NOT_ACTIVE:409,DUPLICATE_ID:409,DUPLICATE_REFERENCE:409,REFUND_LIMIT:409,ALREADY_ISSUED:409,RENEWAL_EXISTS:409,REVISION_CONFLICT:409,INVALID_TRANSITION:409,SOURCE_CHANGED:409,TRANSACTION_ABORTED:409,CONFLICT:409,REVISION_LIMIT:409,LEDGER_CAPACITY:409,TRACKING_LIMIT:409
};
const token=v=>typeof v==="string"&&v.length>0&&v.length<=8192&&!/\s/.test(v);
export function makePartnershipApi({readConfig,services,verifyIdToken,verifyAppCheck,administratorUids,reserveRequest}){
 if([readConfig,verifyIdToken,verifyAppCheck,reserveRequest].some(f=>typeof f!=="function")||!Array.isArray(administratorUids)||!administratorUids.length||administratorUids.some(u=>typeof u!=="string"||!u.trim()||u.length>128))throw Error("Trusted configuration required");
 for(const [,group,method] of Object.values(routes))if(typeof services?.[group]?.[method]!=="function")throw Error("Missing service route");
 const admins=new Set(administratorUids);
 return async(req,res)=>{
  res.set("Cache-Control","no-store");res.set("Vary","Origin");
  const error=(status,code)=>res.status(status).json({success:false,error:code});
  let config;try{config=readConfig()}catch{return error(503,"NOT_ENABLED")}
  if(!config)return error(503,"NOT_ENABLED");
  const origin=req.get("Origin")||"";
  if(!config.allowedOrigins.includes(origin))return error(403,"ORIGIN_NOT_ALLOWED");
  res.set("Access-Control-Allow-Origin",origin);res.set("Access-Control-Allow-Methods","POST, OPTIONS");res.set("Access-Control-Allow-Headers","Content-Type, Authorization, X-Firebase-AppCheck");
  if(!Object.hasOwn(routes,req.path))return error(404,"ROUTE_NOT_FOUND");
  if(req.method==="OPTIONS")return res.status(204).end();
  if(req.method!=="POST")return error(405,"METHOD_NOT_ALLOWED");
  if(!/^application\/json(?:\s*;|$)/i.test(req.get("Content-Type")||""))return error(415,"CONTENT_TYPE_REQUIRED");
  if(!Number.isSafeInteger(req.rawBody?.length)||req.rawBody.length<2||req.rawBody.length>32768)return error(413,"INVALID_BODY_SIZE");
  if(!req.body||Object.getPrototypeOf(req.body)!==Object.prototype)return error(400,"INVALID_INPUT");
  const [role,group,method]=routes[req.path];
  if(method==="listOwn"&&Object.keys(req.body).length)return error(400,"INVALID_INPUT");
  const appCheckToken=req.get("X-Firebase-AppCheck")||"";
  if(!token(appCheckToken))return error(401,"APP_CHECK_REQUIRED");
  try{if((await verifyAppCheck(appCheckToken))?.appId!==config.expectedAppId)return error(401,"INVALID_APP_CHECK")}catch{return error(401,"INVALID_APP_CHECK")}
  let idToken="",uid=null;
  if(role!=="public"){
   const header=req.get("Authorization")||"";
   if(!header.startsWith("Bearer ")||!token(header.slice(7)))return error(401,"AUTH_REQUIRED");
   idToken=header.slice(7);
   let user;try{user=await verifyIdToken(idToken,true)}catch{return error(401,"INVALID_IDENTITY")}
   if(typeof user?.uid!=="string"||!user.uid||user.uid.length>128||user.email_verified!==true)return error(401,"INVALID_IDENTITY");
   if(role==="admin"&&!admins.has(user.uid))return error(403,"ADMIN_REQUIRED");
   uid=user.uid;
  }
  try{if(!await reserveRequest({role,uid})){res.set("Retry-After","60");return error(429,"RATE_LIMITED")}}catch{return error(503,"RATE_LIMIT_UNAVAILABLE")}
  try{
   const data=await services[group][method]({idToken,appCheckToken},req.body);
   return res.status(200).json({success:true,data:data??null});
  }catch(e){return Object.hasOwn(known,e?.code)?error(known[e.code],e.code):error(500,"INTERNAL_ERROR")}
 };
}
