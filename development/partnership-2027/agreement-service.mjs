// Server-side candidate. No HTTP export or production writes; caller must provide trusted dependencies.
import {agreement,PACKAGES} from "./ledger.mjs";
const MAX_REVISION=100;
const transitions={draft:{revise:"draft",send:"sent",cancel:"cancelled"},sent:{revise:"draft",sign:"signed",cancel:"cancelled"},signed:{end:"ended",cancel:"cancelled"},ended:{},cancelled:{}};
const fail=(code,message=code)=>{const e=new Error(message);e.code=code;throw e};
const text=(v,max)=>{if(typeof v!=="string"||!v.trim()||v.length>max)fail("INVALID_FIELDS");return v.trim()};
const key=v=>{if(typeof v!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(v))fail("INVALID_ID");return v};
const only=(o,keys)=>{if(!o||typeof o!=="object"||Array.isArray(o)||Object.keys(o).some(k=>!keys.includes(k)))fail("INVALID_FIELDS")};
const stamp=clock=>{const now=clock();if(!Number.isSafeInteger(now)||now<1)fail("CLOCK_UNAVAILABLE");return now};
function terms(input,base){
 only(input,["cashPence","inKindPence","start","end","benefits"]);
 try{
  const a=agreement({id:base.agreementId,name:base.name,programme:base.programme,packageId:base.packageId,cashPence:input.cashPence,inKindPence:input.inKindPence,start:input.start,end:input.end,agreementStatus:"draft",renewalStatus:"not_contacted"});
  return {cashPence:a.cashPence,inKindPence:a.inKindPence,start:a.start,end:a.end,benefits:text(input.benefits,3000)};
 }catch{fail("INVALID_TERMS")}
}
function revisionEntry(record,action,actorUid,at,reason){
 return {revision:record.revision,action,actorUid,at,reason,status:record.status,terms:{...record.terms},...(record.signatureReference?{signatureReference:record.signatureReference}:{})};
}
export function makeAgreementService({verifyAdministrator,readApplication,transactAgreement,clock=Date.now}){
 if([verifyAdministrator,readApplication,transactAgreement,clock].some(f=>typeof f!=="function"))throw Error("Trusted server dependencies required");
 const admin=async context=>{let uid;try{uid=await verifyAdministrator(context)}catch{fail("UNAUTHORIZED")}if(typeof uid!=="string"||!uid.trim()||uid.length>128)fail("UNAUTHORIZED");return uid};
 async function commit(id,mutate){
  let failure;const outcome=await transactAgreement(id,current=>{failure=undefined;try{return mutate(current)}catch(err){failure=err;return undefined}});
  if(!outcome?.committed){if(failure)throw failure;fail("CONFLICT")}
  return outcome.value;
 }
 return {
  async create(context,input){
   const actorUid=await admin(context);only(input,["applicationId","terms","reason"]);
   const applicationId=key(input.applicationId),reason=text(input.reason,500);
   const source=await readApplication(applicationId);
   if(!source||source.schemaVersion!==2027||source.status!=="approved")fail("APPLICATION_NOT_APPROVED");
   if(!Object.hasOwn(PACKAGES,source.packageId)||PACKAGES[source.packageId].type!==source.type)fail("INVALID_APPLICATION_PACKAGE");
   const base={schemaVersion:2027,agreementId:"WP27-"+applicationId,applicationId,programme:source.type,packageId:source.packageId,name:text(source.fullName,150)};
   const value=terms(input.terms,base),at=stamp(clock);
   return commit(applicationId,current=>{
    if(current!==null&&current!==undefined)fail("AGREEMENT_EXISTS");
    const record={...base,terms:value,status:"draft",revision:1,createdAt:at,createdBy:actorUid,updatedAt:at,updatedBy:actorUid};
    return {...record,history:{r000001:revisionEntry(record,"create",actorUid,at,reason)}};
   });
  },
  async update(context,input){
   const actorUid=await admin(context);only(input,["applicationId","expectedRevision","action","terms","reason","signatureReference","confirmSigned"]);
   const id=key(input.applicationId),reason=text(input.reason,500),action=input.action;
   if(!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<1||!["revise","send","sign","end","cancel"].includes(action))fail("INVALID_FIELDS");
   if(action!=="revise"&&input.terms!==undefined)fail("INVALID_FIELDS");
   if(action!=="sign"&&(input.signatureReference!==undefined||input.confirmSigned!==undefined))fail("INVALID_FIELDS");
   if(action==="sign"&&input.confirmSigned!==true)fail("SIGNATURE_CONFIRMATION_REQUIRED");
   const signatureReference=action==="sign"?text(input.signatureReference,150):null;
   // The approval is checked again for the decision to sign. It is a read check,
   // not an atomic transaction across the existing legacy application path.
   if(action==="sign"){const source=await readApplication(id);if(!source||source.schemaVersion!==2027||source.status!=="approved")fail("APPLICATION_NOT_APPROVED")}
   const at=stamp(clock);
   return commit(id,current=>{
    if(!current)fail("AGREEMENT_NOT_FOUND");
    if(current.revision!==input.expectedRevision)fail("REVISION_CONFLICT");
    if(current.revision>=MAX_REVISION)fail("REVISION_LIMIT");
    if(!Object.hasOwn(transitions,current.status)||!Object.hasOwn(transitions[current.status],action))fail("INVALID_TRANSITION");
    const value=action==="revise"?terms(input.terms,current):current.terms;
    const record={...current,terms:value,status:transitions[current.status][action],revision:current.revision+1,updatedAt:at,updatedBy:actorUid,...(signatureReference?{signatureReference}:{})};
    const revisionKey="r"+String(record.revision).padStart(6,"0");
    if(!current.history||Object.hasOwn(current.history,revisionKey))fail("INVALID_HISTORY");
    record.history={...current.history,[revisionKey]:revisionEntry(record,action,actorUid,at,reason)};
    return record;
   });
  }
 };
}
