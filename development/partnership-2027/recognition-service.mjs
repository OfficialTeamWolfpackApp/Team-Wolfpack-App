// Isolated candidate: recognition records only, never changes user roles or legacy badges.
import {RECOGNITION,CERTIFICATES} from "./recognition.mjs";
import {dateValid,ukToday} from "./ledger.mjs";
const fail=code=>{throw Object.assign(Error(code),{code})};
const key=v=>{if(typeof v!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(v)||["__proto__","constructor","prototype"].includes(v))fail("INVALID_ID");return v};
const text=(v,max=150)=>{if(typeof v!=="string"||!v.trim()||v.length>max||/[\x00-\x1f\x7f]/.test(v))fail("INVALID_INPUT");return v.trim()};
const only=(o,k)=>{if(!o||typeof o!=="object"||Array.isArray(o)||Object.keys(o).some(x=>!k.includes(x)))fail("INVALID_INPUT")};
export function makeRecognitionService({verifyAdministrator,verifyPublicApp,readAgreement,readLedger,readRecognition,readSnapshot,transactRecognition,clock=Date.now}){
 if([verifyAdministrator,verifyPublicApp,readAgreement,readLedger,readRecognition,transactRecognition,clock].some(f=>typeof f!=="function"))throw Error("Trusted dependencies required");
 async function admin(c){let u;try{u=await verifyAdministrator(c)}catch{}if(typeof u!=="string"||!u.trim()||u.length>128)fail("UNAUTHORIZED");return u}
 const stamp=()=>{const n=clock();if(!Number.isSafeInteger(n)||n<1)fail("CLOCK_UNAVAILABLE");return n};
 function eligibilitySnapshot(id,at,a,ledger){
  const today=ukToday(new Date(at));
  const p=RECOGNITION.find(x=>x.packageId===a?.packageId&&x.programme===a?.programme);
  if(!a||a.schemaVersion!==2027||a.agreementId!=="WP27-"+id||a.status!=="signed"||!p||!dateValid(a.terms?.start)||!dateValid(a.terms?.end)||a.terms.start>today||a.terms.end<today||!Number.isSafeInteger(a.terms.cashPence)||a.terms.cashPence<0||!Number.isSafeInteger(a.terms.inKindPence)||a.terms.inKindPence<0)fail("NOT_ELIGIBLE");
  if(ledger&&ledger.schemaVersion!==1)fail("NOT_ELIGIBLE");
  const received=Object.values(ledger?.transactions||{}).filter(t=>t.agreementId===a.agreementId&&t.status==="verified").reduce((s,t)=>s+t.amountPence,0);
  if(!Number.isSafeInteger(received)||received<a.terms.cashPence)fail("CASH_NOT_SETTLED");
  return {a,p};
 }
 async function eligibility(id,at){return eligibilitySnapshot(id,at,await readAgreement(id),await readLedger())}
 async function commit(id,fn){let err;const r=await transactRecognition(id,(current,snapshot)=>{err=undefined;try{return fn(current,snapshot)}catch(e){err=e;return undefined}});if(!r?.committed){if(err)throw err;fail("CONFLICT")}return r.value}
 function consent(input){
  if(typeof input.publicConsent!=="boolean")fail("INVALID_INPUT");
  if(!input.publicConsent){if(input.displayName!==undefined||input.consentReference!==undefined)fail("INVALID_INPUT");return {publicConsent:false}}
  return {publicConsent:true,displayName:text(input.displayName,100),consentReference:text(input.consentReference)};
 }
 function audit(action,actor,at,reason,record){return {action,actor,at,reason,status:record.status,publicConsent:record.publicConsent,...(record.publicConsent?{displayName:record.displayName,consentReference:record.consentReference}:{})}}
 return {
  async issue(ctx,input){
   const actor=await admin(ctx);only(input,["applicationId","confirmEntitlement","entitlementReference","publicConsent","displayName","consentReference","reason"]);
   const id=key(input.applicationId),at=stamp(),reason=text(input.reason,300);
   if(input.confirmEntitlement!==true)fail("CONFIRMATION_REQUIRED");
   const entitlementReference=text(input.entitlementReference),visibility=consent(input),{a,p}=await eligibility(id,at);
   const r={schemaVersion:2027,applicationId:id,agreementId:a.agreementId,certificateReference:"WP27-CERT-"+id,packageId:p.packageId,programme:p.programme,packageName:p.name,badgeId:p.badgeId,certificateTitle:CERTIFICATES[p.programme],name:text(a.name,150),validFrom:a.terms.start,validUntil:a.terms.end,entitlementReference,status:"issued",revision:1,issuedAt:at,issuedBy:actor,...visibility};
   return commit(id,(current,snapshot)=>{if(current)fail("ALREADY_ISSUED");if(snapshot) {const {a:latest,p:packageNow}=eligibilitySnapshot(id,stamp(),snapshot.agreement,snapshot.ledger);if(latest.packageId!==a.packageId||latest.name!==a.name||latest.terms.start!==a.terms.start||latest.terms.end!==a.terms.end||latest.terms.cashPence!==a.terms.cashPence||latest.terms.inKindPence!==a.terms.inKindPence||packageNow.badgeId!==p.badgeId)fail("CONFLICT")}return {...r,history:{r000001:audit("issue",actor,at,reason,r)}}});
  },
  async update(ctx,input){
   const actor=await admin(ctx);only(input,["applicationId","expectedRevision","action","reason","publicConsent","displayName","consentReference"]);
   const id=key(input.applicationId),at=stamp(),reason=text(input.reason,300);
   if(!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<1||!["consent","revoke"].includes(input.action))fail("INVALID_INPUT");
   if(input.action==="revoke"&&["publicConsent","displayName","consentReference"].some(k=>input[k]!==undefined))fail("INVALID_INPUT");
   const v=input.action==="revoke"?{publicConsent:false}:consent(input);
   if(v.publicConsent)await eligibility(id,at);
   return commit(id,(current,snapshot)=>{
    if(v.publicConsent&&snapshot)eligibilitySnapshot(id,stamp(),snapshot.agreement,snapshot.ledger);
    if(!current)fail("NOT_FOUND");if(current.revision!==input.expectedRevision)fail("REVISION_CONFLICT");if(current.status!=="issued")fail("INVALID_TRANSITION");if(current.revision>=100)fail("REVISION_LIMIT");
    const {displayName,consentReference,...rest}=current;
    const r={...rest,...v,status:input.action==="revoke"?"revoked":"issued",revision:current.revision+1};
    return {...r,history:{...current.history,["r"+String(r.revision).padStart(6,"0")]:audit(input.action,actor,at,reason,r)}};
   });
  },
  async getPrivate(ctx,input){await admin(ctx);only(input,["applicationId"]);return await readRecognition(key(input.applicationId))},
  // Candidate read-only public projection. No public database materialization or endpoint.
  async getPublic(ctx,input){
   let ok=false;try{ok=await verifyPublicApp(ctx)}catch{}if(ok!==true)fail("UNAUTHORIZED");
   only(input,["applicationId"]);const id=key(input.applicationId),at=stamp(),snapshot=readSnapshot?await readSnapshot():undefined,r=readSnapshot?snapshot?.recognitions?.[id]:await readRecognition(id);
   if(!r||r.status!=="issued"||r.publicConsent!==true)return null;
   try{const {a,p}=readSnapshot?eligibilitySnapshot(id,at,snapshot?.agreements?.[id],snapshot?.financialLedger):await eligibility(id,at);if(r.schemaVersion!==2027||r.applicationId!==id||r.agreementId!==a.agreementId||r.packageId!==p.packageId||r.badgeId!==p.badgeId||r.programme!==p.programme||r.validFrom!==a.terms.start||r.validUntil!==a.terms.end)return null}catch(e){if(["NOT_ELIGIBLE","CASH_NOT_SETTLED"].includes(e.code))return null;throw e}
   const fresh=readSnapshot?r:await readRecognition(id);if(!fresh||fresh.revision!==r.revision||fresh.status!=="issued"||fresh.publicConsent!==true)return null;
   return {displayName:r.displayName,badgeId:r.badgeId,packageName:r.packageName,programme:r.programme,validFrom:r.validFrom,validUntil:r.validUntil};
  }
 };
}
