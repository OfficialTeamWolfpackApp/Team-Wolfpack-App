// Administrator-only, versioned 2027 application decisions. No legacy migration.
import {PACKAGES} from "./ledger.mjs";
const fail=code=>{throw Object.assign(Error(code),{code})};
const key=v=>{if(typeof v!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(v)||["__proto__","constructor","prototype"].includes(v))fail("INVALID_ID");return v};
const only=(o,k)=>{if(!o||typeof o!=="object"||Array.isArray(o)||Object.keys(o).some(x=>!k.includes(x)))fail("INVALID_INPUT")};
const valid=r=>r?.schemaVersion===2027&&Object.hasOwn(PACKAGES,r.packageId)&&PACKAGES[r.packageId].type===r.type&&["new","in_progress","approved","declined","completed"].includes(r.status);
const rev=r=>r.reviewRevision===undefined?0:r.reviewRevision;
function detail(id,r){
 if(!valid(r))fail("NOT_FOUND");
 const result={applicationId:id,status:r.status,revision:rev(r),programme:r.type,packageId:r.packageId,packageName:PACKAGES[r.packageId].name,proposedAmountPence:r.proposedAmountPence??null,contactConsent:r.contactConsent===true,history:r.reviewHistory||{}};
 for(const k of ["fullName","email","telephone","location","businessName","businessSector","creatorName","portfolio","contributionType","bio","message","preferredStart"])if(typeof r[k]==="string")result[k]=r[k];
 return result;
}
export function makeApplicationReviewService({verifyAdministrator,readApplication,transactApplication,clock=Date.now}){
 if([verifyAdministrator,readApplication,transactApplication,clock].some(f=>typeof f!=="function"))throw Error("Trusted dependencies required");
 async function admin(c){let u;try{u=await verifyAdministrator(c)}catch{}if(typeof u!=="string"||!u.trim()||u.length>128)fail("UNAUTHORIZED");return u}
 return {
  async detail(ctx,input){await admin(ctx);only(input,["applicationId"]);const id=key(input.applicationId);return detail(id,await readApplication(id))},
  async decide(ctx,input){
   const actor=await admin(ctx);only(input,["applicationId","expectedRevision","expectedStatus","decision","reason"]);
   const id=key(input.applicationId),at=clock(),reason=input.reason;
   if(!Number.isSafeInteger(at)||at<1||!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<0||!["new","in_progress"].includes(input.expectedStatus)||!["in_progress","approved","declined"].includes(input.decision)||typeof reason!=="string"||!reason.trim()||reason.length>300||/[\x00-\x1f\x7f]/.test(reason))fail("INVALID_INPUT");
   let failure;const result=await transactApplication(id,r=>{failure=undefined;try{
    if(!valid(r))fail("NOT_FOUND");if(rev(r)!==input.expectedRevision||r.status!==input.expectedStatus)fail("REVISION_CONFLICT");
    if(!["new","in_progress"].includes(r.status)||r.status===input.decision)fail("INVALID_TRANSITION");
    const revision=rev(r)+1,entry="r"+String(revision).padStart(6,"0");
    if(revision>100||Object.hasOwn(r.reviewHistory||{},entry))fail("REVISION_LIMIT");
    return {...r,status:input.decision,reviewRevision:revision,reviewHistory:{...r.reviewHistory,[entry]:{from:r.status,to:input.decision,actor,at,reason:reason.trim()}}};
   }catch(e){failure=e;return undefined}});
   if(!result?.committed){if(failure)throw failure;fail("CONFLICT")}
   return detail(id,result.value);
  }
 };
}
