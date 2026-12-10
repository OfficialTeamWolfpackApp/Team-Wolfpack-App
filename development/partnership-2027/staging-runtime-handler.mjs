// Gate and bounded per-instance throttle before dispatch. Not a distributed abuse limit.
export function makeStagingRuntimeHandler({readConfig,makeApi,makeSubmission,clock=Date.now,limit=120}){
 if(!Number.isSafeInteger(limit)||limit<1||[readConfig,makeApi,makeSubmission,clock].some(f=>typeof f!=="function"))throw Error("Invalid runtime dependencies");
 let bucket=-1,used=0;
 return async(req,res)=>{
  res.set("Cache-Control","no-store");res.set("Vary","Origin");
  const error=(s,code)=>res.status(s).json({success:false,error:code});
  let c;try{c=readConfig()}catch{return error(503,"NOT_ENABLED")}
  if(!c)return error(503,"NOT_ENABLED");
  const origin=req.get("Origin")||"";
  if(!c.allowedOrigins.includes(origin))return error(403,"ORIGIN_NOT_ALLOWED");
  res.set("Access-Control-Allow-Origin",origin);res.set("Access-Control-Allow-Methods","POST, OPTIONS");res.set("Access-Control-Allow-Headers","Content-Type, Authorization, X-Firebase-AppCheck");
  const isSubmit=req.path==="/submit",isApi=/^\/v1\/[a-z]+\/[a-z]+$/.test(req.path);
  if(!isSubmit&&!isApi)return error(404,"ROUTE_NOT_FOUND");
  if(isSubmit?!c.submissionEnabled:!c.apiEnabled)return error(503,"NOT_ENABLED");
  if(req.method==="OPTIONS")return res.status(204).end();
  if(req.method!=="POST")return error(405,"METHOD_NOT_ALLOWED");
  if(!/^application\/json(?:\s*;|$)/i.test(req.get("Content-Type")||""))return error(415,"CONTENT_TYPE_REQUIRED");
  if(!Number.isSafeInteger(req.rawBody?.length)||req.rawBody.length<2||req.rawBody.length>32768)return error(413,"INVALID_BODY_SIZE");
  if(!req.body||Object.getPrototypeOf(req.body)!==Object.prototype)return error(400,"INVALID_INPUT");
  const minute=Math.floor(clock()/60000);if(!Number.isSafeInteger(minute))return error(503,"NOT_ENABLED");
  if(minute!==bucket){bucket=minute;used=0}
  if(used>=limit){res.set("Retry-After","60");return error(429,"RATE_LIMITED")}
  used++;
  try{return await (isSubmit?makeSubmission(c):makeApi(c))(req,res)}
  catch{return error(500,"INTERNAL_ERROR")}
 };
}
