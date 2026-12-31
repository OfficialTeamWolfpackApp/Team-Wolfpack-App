import {randomBytes} from 'node:crypto';
import {prepareAmendmentRequest} from './agreement-amendment.mjs';
// transactCurrent must atomically read authoritative agreement/invitation,
// insert the request and update agreement status, or commit nothing.
// It must rerun the synchronous callback on conflicts and reject collisions.
export function createAmendmentHandler({verifyIdToken,transactCurrent,clock=Date.now}){
 return async function handle(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  const deny=status=>res.status(status).json({error:'Amendment submission unavailable'});
  if(req.method!=='POST'){res.setHeader('Allow','POST');return deny(405)}
  const auth=req.headers?.authorization;
  if(typeof auth!=='string'||!/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(auth))return deny(401);
  const body=req.body;
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['agreementRef','token','items'].includes(k)))return deny(400);
  const {agreementRef,token,items}=body;
  if(typeof agreementRef!=='string'||!/^[A-Z0-9-]{1,80}$/.test(agreementRef)||typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)||!Array.isArray(items)||items.length<1||items.length>20)return deny(400);
  let decoded;
  try{decoded=await verifyIdToken(auth.slice(7),true)}catch{return deny(401)}
  if(typeof decoded?.uid!=='string'||decoded.email_verified!==true)return deny(403);
  const requestId=randomBytes(16).toString('hex');
  try{
   await transactCurrent(agreementRef,current=>{
    if(current?.agreement?.agreementRef!==agreementRef)throw Error('Submission denied');
    return prepareAmendmentRequest({agreement:current.agreement,invitation:current.invitation,identity:{uid:decoded.uid,emailVerified:true},token,now:clock()},{requestId,items});
   });
   return res.status(201).json({requestId,status:'submitted'});
  }catch{return deny(403)}
 };
}
