// Server-only candidate: renewal offers, recorded acceptance and approval for later activation.
import {PACKAGES,dateValid,ukToday,agreement} from "./ledger.mjs";
const fail=code=>{throw Object.assign(Error(code),{code})};
const key=v=>{if(typeof v!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(v)||["__proto__","constructor","prototype"].includes(v))fail("INVALID_ID");return v};
const text=(v,max=150)=>{if(typeof v!=="string"||!v.trim()||v.length>max||/[\x00-\x1f\x7f]/.test(v))fail("INVALID_INPUT");return v.trim()};
const only=(o,k)=>{if(!o||typeof o!=="object"||Array.isArray(o)||Object.keys(o).some(x=>!k.includes(x)))fail("INVALID_INPUT")};
export function renewalWindow(end,today){
 if(!dateValid(end)||!dateValid(today))fail("INVALID_DATE");
 const days=Math.round((Date.parse(end+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/86400000);
 return {days,status:days<0?"expired":days<=7?"within_7_days":days<=14?"within_14_days":days<=30?"within_30_days":"not_due"};
}
export function makeRenewalService({verifyAdministrator,readAgreement,readRenewal,transactRenewal,clock=Date.now}){
 if([verifyAdministrator,readAgreement,readRenewal,transactRenewal,clock].some(f=>typeof f!=="function"))throw Error("Trusted dependencies required");
 async function admin(c){let u;try{u=await verifyAdministrator(c)}catch{}if(typeof u!=="string"||!u.trim()||u.length>128)fail("UNAUTHORIZED");return u}
 const stamp=()=>{const n=clock();if(!Number.isSafeInteger(n)||n<1)fail("CLOCK_UNAVAILABLE");return n};
 function validateSource(id,a){
  if(!a||a.schemaVersion!==2027||a.agreementId!=="WP27-"+id||!["signed","ended"].includes(a.status)||!dateValid(a.terms?.end)||!Object.hasOwn(PACKAGES,a.packageId)||PACKAGES[a.packageId].type!==a.programme)fail("AGREEMENT_NOT_ELIGIBLE");
  return a;
 }
 async function source(id){return validateSource(id,await readAgreement(id))}
 function terms(input,a,at){
  only(input,["packageId","cashPence","inKindPence","start","end","benefits"]);
  let result;try{result=agreement({id:a.agreementId,name:a.name,programme:a.programme,packageId:input.packageId,cashPence:input.cashPence,inKindPence:input.inKindPence,start:input.start,end:input.end,agreementStatus:"draft",renewalStatus:"not_contacted"})}catch{fail("INVALID_TERMS")}
  if(result.start<=a.terms.end||result.start<ukToday(new Date(at)))fail("OVERLAPPING_OR_PAST_TERM");
  // A term can be 365 or 366 inclusive calendar days.
  const duration=(Date.parse(result.end+"T00:00:00Z")-Date.parse(result.start+"T00:00:00Z"))/86400000+1;
  if(![365,366].includes(duration))fail("ANNUAL_TERM_REQUIRED");
  return {packageId:result.packageId,cashPence:result.cashPence,inKindPence:result.inKindPence,start:result.start,end:result.end,benefits:text(input.benefits,3000)};
 }
 async function commit(id,fn){let err;const r=await transactRenewal(id,(current,snapshot)=>{err=undefined;try{return fn(current,snapshot)}catch(e){err=e;return undefined}});if(!r?.committed){if(err)throw err;fail("CONFLICT")}return r.value}
 const event=(action,actor,at,reason,r)=>({action,actor,at,reason,status:r.status,terms:r.terms,...(r.acceptanceReference?{acceptanceReference:r.acceptanceReference}:{})});
 return {
  async preview(ctx,input){
   await admin(ctx);only(input,["applicationId"]);const id=key(input.applicationId),a=await source(id),at=stamp();
   return {agreementId:a.agreementId,end:a.terms.end,...renewalWindow(a.terms.end,ukToday(new Date(at))),renewal:await readRenewal(id)};
  },
  async create(ctx,input){
   const actor=await admin(ctx);only(input,["applicationId","terms","reason"]);const id=key(input.applicationId),a=await source(id),at=stamp(),reason=text(input.reason,300),t=terms(input.terms,a,at);
   const r={schemaVersion:2027,applicationId:id,sourceAgreementId:a.agreementId,sourcePackageId:a.packageId,sourceEnd:a.terms.end,programme:a.programme,renewalReference:"WP27-REN-"+id,terms:t,status:"draft",revision:1,createdAt:at,createdBy:actor};
   return commit(id,(current,snapshot)=>{if(current)fail("RENEWAL_EXISTS");if(snapshot){const latest=validateSource(id,snapshot.agreement);if(latest.terms.end!==a.terms.end||latest.packageId!==a.packageId||latest.programme!==a.programme||latest.name!==a.name)fail("SOURCE_CHANGED");terms(input.terms,latest,stamp())}return {...r,history:{r000001:event("create",actor,at,reason,r)}}});
  },
  async update(ctx,input){
   const actor=await admin(ctx);only(input,["applicationId","expectedRevision","action","reason","terms","confirmAccepted","acceptanceReference"]);
   const id=key(input.applicationId),at=stamp(),reason=text(input.reason,300),action=input.action;
   if(!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<1||!["revise","offer","accept","approve","decline","cancel"].includes(action))fail("INVALID_INPUT");
   if(action!=="revise"&&input.terms!==undefined)fail("INVALID_INPUT");
   if(action!=="accept"&&(input.confirmAccepted!==undefined||input.acceptanceReference!==undefined))fail("INVALID_INPUT");
   if(action==="accept"&&input.confirmAccepted!==true)fail("ACCEPTANCE_REQUIRED");
   const ref=action==="accept"?text(input.acceptanceReference):null;
   const a=["decline","cancel"].includes(action)?null:await source(id);
   const revised=action==="revise"?terms(input.terms,a,at):null;
   const transitions={draft:{revise:"draft",offer:"offered",cancel:"cancelled"},offered:{revise:"draft",accept:"accepted",decline:"declined",cancel:"cancelled"},accepted:{approve:"approved_pending_activation",cancel:"cancelled"}};
   return commit(id,(current,snapshot)=>{
    if(!current)fail("NOT_FOUND");if(current.revision!==input.expectedRevision)fail("REVISION_CONFLICT");if(current.revision>=100)fail("REVISION_LIMIT");
    const next=transitions[current.status]?.[action];if(!next)fail("INVALID_TRANSITION");
    if(a&&(a.agreementId!==current.sourceAgreementId||a.terms.end!==current.sourceEnd||a.packageId!==current.sourcePackageId))fail("SOURCE_CHANGED");
    if(a&&!revised)terms(current.terms,a,at);
    if(a&&snapshot){const latest=validateSource(id,snapshot.agreement);if(latest.agreementId!==current.sourceAgreementId||latest.terms.end!==current.sourceEnd||latest.packageId!==current.sourcePackageId||latest.programme!==current.programme||latest.name!==a.name)fail("SOURCE_CHANGED");terms(revised||current.terms,latest,stamp())}
    const r={...current,terms:revised||current.terms,status:next,revision:current.revision+1,...(ref?{acceptanceReference:ref}:{})};
    return {...r,history:{...current.history,["r"+String(r.revision).padStart(6,"0")]:event(action,actor,at,reason,r)}};
   });
  }
 };
}
