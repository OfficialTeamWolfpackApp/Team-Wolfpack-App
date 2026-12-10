// Separate owner-only badge projection, no writes to accounts, roles or legacy badges.
import {RECOGNITION} from "./recognition.mjs";
import {dateValid,ukToday} from "./ledger.mjs";
const fail=code=>{throw Object.assign(Error(code),{code})};
export function makeProfileRecognitionService({getOwn,readRecognition,readAgreement,readLedger,readSnapshot,clock=Date.now}){
 if([getOwn,readRecognition,readAgreement,readLedger,clock].some(f=>typeof f!=="function"))throw Error("Trusted dependencies required");
 return {async badge(ctx,input){
  if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).some(k=>k!=="applicationId")||typeof input.applicationId!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(input.applicationId)||["__proto__","constructor","prototype"].includes(input.applicationId))fail("INVALID_INPUT");
  const id=input.applicationId,own=await getOwn(ctx,{applicationId:id});
  if(own?.applicationReference!==id)fail("NOT_FOUND");
  const snapshot=readSnapshot?await readSnapshot():undefined;
  const [r,a,l]=readSnapshot?[snapshot?.recognitions?.[id],snapshot?.agreements?.[id],snapshot?.financialLedger]:await Promise.all([readRecognition(id),readAgreement(id),readLedger()]);
  if(readSnapshot&&snapshot?.trackingLinks?.[id]?.state!=="linked")fail("NOT_FOUND");
  const p=RECOGNITION.find(x=>x.packageId===own.packageId&&x.programme===own.programme);
  const today=ukToday(new Date(clock()));
  const cash=a?.terms?.cashPence;
  const received=Object.values(l?.transactions||{}).filter(t=>t.agreementId==="WP27-"+id&&t.status==="verified").reduce((s,t)=>s+t.amountPence,0);
  const eligible=own.status==="agreement_signed"&&p&&r?.schemaVersion===2027&&r.applicationId===id&&r.agreementId==="WP27-"+id&&r.status==="issued"&&r.packageId===p.packageId&&r.badgeId===p.badgeId&&a?.schemaVersion===2027&&a.agreementId===r.agreementId&&a.status==="signed"&&a.packageId===p.packageId&&a.programme===p.programme&&dateValid(r.validFrom)&&dateValid(r.validUntil)&&r.validFrom===a.terms?.start&&r.validUntil===a.terms?.end&&r.validFrom<=today&&today<=r.validUntil&&(!l||l.schemaVersion===1)&&Number.isSafeInteger(cash)&&cash>=0&&Number.isSafeInteger(received)&&received>=cash;
  const fresh=await getOwn(ctx,{applicationId:id});
  if(JSON.stringify(fresh)!==JSON.stringify(own))fail("CONFLICT");
  if(!eligible)return null;
  const latest=readSnapshot?r:await readRecognition(id);
  if(latest?.revision!==r.revision||latest?.status!=="issued")return null;
  return {badgeId:p.badgeId,packageName:p.name,programme:p.programme,validFrom:r.validFrom,validUntil:r.validUntil};
 }};
}
