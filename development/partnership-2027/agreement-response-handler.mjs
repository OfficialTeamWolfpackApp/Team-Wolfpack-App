import {randomBytes} from 'node:crypto';
import {prepareAgreementResponse,AGREEMENT_RESPONSE_ACTIONS,DECLINE_REASON_LIMIT} from './agreement-response.mjs';
// Adapter must atomically read current agreement and invitation, persist the
// response and status together, reject collisions and retry on conflicts.
// Resolve only after a successful commit. No ledger or signature mutation.
export function createAgreementResponseHandler({verifyIdToken,transactCurrent,clock=Date.now}){
 if(typeof verifyIdToken!=='function'||typeof transactCurrent!=='function'||typeof clock!=='function')throw Error('Invalid response adapter');
 return async function handle(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  const deny=status=>res.status(status).json({error:'Agreement response unavailable'});
  if(req.method!=='POST'){res.setHeader('Allow','POST');return deny(405)}
  const auth=req.headers?.authorization;
  if(typeof auth!=='string'||!/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(auth))return deny(401);
  const body=req.body;
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['agreementRef','token','action','confirmed','reason'].includes(k)))return deny(400);
  const {agreementRef,token,action,confirmed,reason=''}=body;
  if(typeof agreementRef!=='string'||!/^[A-Z0-9][A-Z0-9-]{0,79}$/.test(agreementRef)||typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)||!AGREEMENT_RESPONSE_ACTIONS.includes(action)||confirmed!==true||typeof reason!=='string'||reason.length>DECLINE_REASON_LIMIT)return deny(400);
  let decoded;
  try{decoded=await verifyIdToken(auth.slice(7),true)}catch{return deny(401)}
  if(typeof decoded?.uid!=='string'||!decoded.uid||decoded.email_verified!==true)return deny(403);
  const responseId=randomBytes(16).toString('hex');
  try{
   await transactCurrent(agreementRef,current=>{
    if(current?.agreement?.agreementRef!==agreementRef)throw Error('Response denied');
    return prepareAgreementResponse({agreement:current.agreement,invitation:current.invitation,identity:{uid:decoded.uid,emailVerified:true},token,now:clock()},{responseId,action,confirmed,reason});
   });
   return res.status(201).json({responseId,status:action==='decline'?'declined':'accepted_for_signing'});
  }catch{return deny(403)}
 };
}
