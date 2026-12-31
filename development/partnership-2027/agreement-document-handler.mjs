import {retrievePrivateAgreementPdf} from './agreement-private-document.mjs';
// Dependencies must be server-owned. verifyIdToken must check revocation.
export function createAgreementDocumentHandler({verifyIdToken,loadCurrent,readPrivateObject,clock=Date.now}){
 return async function handle(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  const deny=(status)=>res.status(status).json({error:'Document unavailable'});
  if(req.method!=='POST'){res.setHeader('Allow','POST');return deny(405);}
  const auth=req.headers?.authorization;
  if(typeof auth!=='string'||!/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(auth))return deny(401);
  const body=req.body;
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['agreementRef','token','disposition'].includes(k)))return deny(400);
  const {agreementRef,token,disposition='inline'}=body;
  if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)||typeof agreementRef!=='string'||!/^[A-Z0-9-]{1,80}$/.test(agreementRef)||!['inline','attachment'].includes(disposition))return deny(400);
  let decoded;
  try{decoded=await verifyIdToken(auth.slice(7),true);}catch{return deny(401);}
  if(typeof decoded?.uid!=='string'||decoded.email_verified!==true)return deny(403);
  try{
   const result=await retrievePrivateAgreementPdf({loadCurrent,readPrivateObject,identity:{uid:decoded.uid,emailVerified:true},token,agreementRef,disposition,clock});
   for(const [key,value] of Object.entries(result.headers))res.setHeader(key,value);
   return res.status(200).send(result.body);
  }catch{return deny(403);}
 };
}
