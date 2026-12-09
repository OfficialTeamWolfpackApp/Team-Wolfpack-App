// Server-only candidate. Never expose raw applications or agreement history to applicants.
import {PACKAGES} from "./ledger.mjs";
const fail=code=>{const e=new Error(code);e.code=code;throw e};
const key=v=>{if(typeof v!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(v))fail("INVALID_ID");return v};
const text=(v,max)=>{if(typeof v!=="string"||!v.trim()||v.length>max)fail("INVALID_FIELDS");return v.trim()};
const only=(o,keys)=>{if(!o||typeof o!=="object"||Array.isArray(o)||Object.keys(o).some(k=>!keys.includes(k)))fail("INVALID_FIELDS")};
const validUid=v=>typeof v==="string"&&v.length>0&&v.length<=128;
const email=v=>typeof v==="string"?v.trim().toLowerCase():"";
const applicationStates=new Set(["new","in_progress","approved","declined","completed"]);
function projection(id,source,agreement){
 if(!source||source.schemaVersion!==2027||!Object.hasOwn(PACKAGES,source.packageId)||PACKAGES[source.packageId].type!==source.type||!applicationStates.has(source.status))return null;
 let status={new:"received",in_progress:"under_review",approved:"approved",declined:"declined",completed:"completed"}[source.status];
 if(source.status==="approved"&&agreement?.schemaVersion===2027&&agreement.applicationId===id&&agreement.packageId===source.packageId&&agreement.programme===source.type){
  status=({draft:"agreement_preparing",sent:"agreement_sent",signed:"agreement_signed",ended:"agreement_ended",cancelled:"agreement_cancelled"})[agreement.status]||status;
 }
 // No names, email, phone, financial values, signature references, notes or other applicant data.
 return {applicationReference:id,programme:source.type,packageId:source.packageId,packageName:PACKAGES[source.packageId].name,status};
}
export function makeApplicantTrackingService({verifyIdentity,isAdministrator,lookupAccount,readApplication,readAgreement,readLink,findLinksByOwner,transactLink,clock=Date.now}){
 if([verifyIdentity,isAdministrator,lookupAccount,readApplication,readAgreement,readLink,findLinksByOwner,transactLink,clock].some(f=>typeof f!=="function"))throw Error("Trusted server dependencies required");
 async function identity(ctx,admin=false){let user;try{user=await verifyIdentity(ctx)}catch{fail("UNAUTHORIZED")}if(!validUid(user?.uid)||user.emailVerified!==true||(admin&&!isAdministrator(user.uid)))fail("UNAUTHORIZED");return user.uid}
 const now=()=>{const v=clock();if(!Number.isSafeInteger(v)||v<1)fail("CLOCK_UNAVAILABLE");return v};
 async function commit(id,fn){let failure;const r=await transactLink(id,current=>{failure=undefined;try{return fn(current)}catch(e){failure=e;return undefined}});if(!r?.committed){if(failure)throw failure;fail("CONFLICT")}return r.value}
 async function own(uid,id){
  const link=await readLink(id);if(!link||link.state!=="linked"||link.ownerUid!==uid)return null;
  const [source,agreement]=await Promise.all([readApplication(id),readAgreement(id)]);
  const again=await readLink(id);if(!again||again.state!=="linked"||again.ownerUid!==uid||again.revision!==link.revision)return null;
  return projection(id,source,agreement);
 }
 return {
  async link(context,input){
   const actorUid=await identity(context,true);only(input,["applicationId","ownerUid","identityConfirmed","evidenceReference","reason"]);
   const id=key(input.applicationId),uid=input.ownerUid;if(!validUid(uid)||input.identityConfirmed!==true)fail("IDENTITY_CONFIRMATION_REQUIRED");
   const evidenceReference=text(input.evidenceReference,150),reason=text(input.reason,500);
   const [source,account]=await Promise.all([readApplication(id),lookupAccount(uid)]);
   if(!source||!projection(id,source,null))fail("APPLICATION_NOT_FOUND");
   // UID must be explicitly selected by an administrator and independently verified by Firebase Auth.
   if(account?.uid!==uid||account.emailVerified!==true||account.disabled===true||!email(account.email)||email(account.email)!==email(source.email))fail("IDENTITY_MISMATCH");
   const at=now();
   return commit(id,current=>{if(current)fail("LINK_ALREADY_EXISTS");return {schemaVersion:2027,applicationId:id,ownerUid:uid,state:"linked",revision:1,createdAt:at,updatedAt:at,audit:{r000001:{action:"link",actorUid,at,reason,evidenceReference}}}});
  },
  async revoke(context,input){
   const actorUid=await identity(context,true);only(input,["applicationId","expectedRevision","reason"]);
   const id=key(input.applicationId),reason=text(input.reason,500),at=now();
   if(input.expectedRevision!==1)fail("REVISION_CONFLICT");
   return commit(id,current=>{if(!current||current.state!=="linked"||current.revision!==1)fail("LINK_NOT_ACTIVE");return {...current,state:"revoked",revision:2,updatedAt:at,audit:{...current.audit,r000002:{action:"revoke",actorUid,at,reason}}}});
  },
  async getOwn(context,input){const uid=await identity(context);only(input,["applicationId"]);const result=await own(uid,key(input.applicationId));if(!result)fail("NOT_FOUND");return result},
  async listOwn(context){const uid=await identity(context),links=await findLinksByOwner(uid);if(!Array.isArray(links)||links.length>50)fail("TRACKING_LIMIT");const results=[];for(const id of links){const result=await own(uid,key(id));if(result)results.push(result)}return results}
 };
}
