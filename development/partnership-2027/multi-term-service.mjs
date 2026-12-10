// Candidate: annual agreement chain in private RTDB. Existing terms remain immutable.
import {createHash} from "node:crypto";
import {agreement,PACKAGES,dateValid,ukToday} from "./ledger.mjs";
import {renewalWindow} from "./renewal-service.mjs";
const fail=code=>{throw Object.assign(Error(code),{code})};
const key=v=>{if(typeof v!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(v)||["__proto__","constructor","prototype"].includes(v))fail("INVALID_ID");return v};
const text=(v,max=150)=>{if(typeof v!=="string"||!v.trim()||v.length>max||/[\x00-\x1f\x7f]/.test(v))fail("INVALID_INPUT");return v.trim()};
const only=(o,k)=>{if(!o||typeof o!=="object"||Array.isArray(o)||Object.keys(o).some(x=>!k.includes(x)))fail("INVALID_INPUT")};
const termKey=id=>"term-"+createHash("sha256").update(id).digest("hex").slice(0,48);
export function makeMultiTermService({verifyAdministrator,readChain,readAgreement,transactPrivate,clock=Date.now}){
 if([verifyAdministrator,readChain,readAgreement,transactPrivate,clock].some(f=>typeof f!=="function"))throw Error("Trusted dependencies required");
 async function admin(c){let u;try{u=await verifyAdministrator(c)}catch{}if(typeof u!=="string"||!u.trim()||u.length>128)fail("UNAUTHORIZED");return u}
 const stamp=()=>{const n=clock();if(!Number.isSafeInteger(n)||n<1)fail("CLOCK_UNAVAILABLE");return n};
 const valid=a=>a?.schemaVersion===2027&&["signed","ended","cancelled"].includes(a.status)&&dateValid(a.terms?.start)&&dateValid(a.terms?.end)&&a.terms.start<=a.terms.end&&Object.hasOwn(PACKAGES,a.packageId)&&PACKAGES[a.packageId].type===a.programme;
 return {
 async activate(ctx,input){
  const actor=await admin(ctx);only(input,["sourceAgreementId","expectedRenewalRevision","confirmSigned","signatureReference","reason"]);
  const id=key(input.sourceAgreementId),at=stamp(),reason=text(input.reason,300);
  if(!Number.isSafeInteger(input.expectedRenewalRevision)||input.expectedRenewalRevision<1)fail("INVALID_INPUT");
  if(input.confirmSigned!==true)fail("SIGNATURE_CONFIRMATION_REQUIRED");
  const signatureReference=text(input.signatureReference),newId=termKey(id);let error;
  const result=await transactPrivate(root=>{
   error=undefined;try{
    const source=root?.agreements?.[id],offer=root?.renewals?.[id];
    if(!valid(source)||source.agreementId!=="WP27-"+id||source.status==="cancelled")fail("AGREEMENT_NOT_ELIGIBLE");
    if(root?.termActivations?.[id])fail("RENEWAL_ALREADY_ACTIVATED");
    if(!offer||offer.schemaVersion!==2027||offer.applicationId!==id||offer.sourceAgreementId!==source.agreementId||offer.sourceEnd!==source.terms.end||offer.sourcePackageId!==source.packageId||offer.programme!==source.programme||offer.status!=="approved_pending_activation"||!offer.acceptanceReference)fail("RENEWAL_NOT_APPROVED");
    if(offer.revision!==input.expectedRenewalRevision)fail("REVISION_CONFLICT");
    const rootId=key(source.rootApplicationId||id),initial=root.agreements?.[rootId];
    if(!valid(initial)||initial.rootApplicationId||initial.status==="cancelled")fail("AGREEMENT_NOT_ELIGIBLE");
    const chain=root.termChains?.[rootId]||{},ids=Object.keys(chain);
    if(ids.length>=20)fail("CHAIN_CAPACITY");
    if(source.rootApplicationId&&(!chain[id]||source.rootApplicationId!==rootId))fail("SOURCE_CHANGED");
    if(ids.length&&ids.some(k=>!valid(root.agreements[k])||root.agreements[k].terms.end>source.terms.end))fail("SOURCE_CHANGED");
    if(root.agreements[newId])fail("RENEWAL_ALREADY_ACTIVATED");
    let t;try{t=agreement({id:"WP27-"+newId,name:source.name,programme:source.programme,packageId:offer.terms.packageId,cashPence:offer.terms.cashPence,inKindPence:offer.terms.inKindPence,start:offer.terms.start,end:offer.terms.end,agreementStatus:"signed",renewalStatus:"not_contacted"})}catch{fail("INVALID_TERMS")}
    const duration=(Date.parse(t.end+"T00:00:00Z")-Date.parse(t.start+"T00:00:00Z"))/86400000+1;
    if(t.start<=source.terms.end||t.start<ukToday(new Date(at)))fail("OVERLAPPING_OR_PAST_TERM");
    if(![365,366].includes(duration))fail("ANNUAL_TERM_REQUIRED");
    const terms={cashPence:t.cashPence,inKindPence:t.inKindPence,start:t.start,end:t.end,benefits:text(offer.terms.benefits,3000)};
    const record={schemaVersion:2027,applicationId:newId,rootApplicationId:rootId,previousAgreementId:source.agreementId,agreementId:t.id,name:t.name,programme:t.programme,packageId:t.packageId,status:"signed",terms,signatureReference,createdAt:at,createdBy:actor,updatedAt:at,updatedBy:actor,revision:1,history:{r000001:{revision:1,action:"activate_renewal",actorUid:actor,at,reason,status:"signed",terms,signatureReference}}};
    const activation={termId:newId,sourceAgreementId:source.agreementId,renewalReference:offer.renewalReference,renewalRevision:offer.revision,acceptanceReference:offer.acceptanceReference,actor,at,reason};
    return {...root,agreements:{...root.agreements,[newId]:record},termChains:{...root.termChains,[rootId]:{...chain,[newId]:true}},termActivations:{...root.termActivations,[id]:activation}};
   }catch(e){error=e;return undefined}
  });
  if(!result?.committed){if(error)throw error;fail("CONFLICT")}
  return result.value.agreements[newId];
 },
 async list(ctx,input){
  await admin(ctx);only(input,["applicationId"]);const id=key(input.applicationId),initial=await readAgreement(id);
  if(!valid(initial)||initial.rootApplicationId)fail("AGREEMENT_NOT_ELIGIBLE");
  const chain=await readChain(id),ids=Object.keys(chain||{});if(ids.length>20)fail("CHAIN_CAPACITY");
  const terms=[initial,...await Promise.all(ids.map(i=>readAgreement(key(i))))];
  if(terms.some(a=>!valid(a)||(a!==initial&&a.rootApplicationId!==id)))fail("SOURCE_CHANGED");
  const today=ukToday(new Date(stamp()));
  return terms.sort((a,b)=>a.terms.start.localeCompare(b.terms.start)).map(a=>({termId:a.applicationId,agreementId:a.agreementId,packageId:a.packageId,packageName:PACKAGES[a.packageId].name,status:a.status,start:a.terms.start,end:a.terms.end,renewal:renewalWindow(a.terms.end,today)}));
 }
 };
}
