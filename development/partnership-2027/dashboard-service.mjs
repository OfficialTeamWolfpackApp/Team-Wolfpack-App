// Read-only staging dashboard: bounded list and individual overview, never writes records.
import {PACKAGES} from "./ledger.mjs";
const fail=code=>{throw Object.assign(Error(code),{code})};
const key=v=>{if(typeof v!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(v)||["__proto__","constructor","prototype"].includes(v))fail("INVALID_ID");return v};
const only=(o,allowed)=>{if(!o||typeof o!=="object"||Array.isArray(o)||Object.keys(o).some(k=>!allowed.includes(k)))fail("INVALID_INPUT")};
const eligible=r=>r?.schemaVersion===2027&&Object.hasOwn(PACKAGES,r.packageId)&&PACKAGES[r.packageId].type===r.type&&["new","in_progress","approved","declined","completed"].includes(r.status);
const row=(id,r)=>({id,name:typeof r.fullName==="string"?r.fullName.slice(0,150):"",programme:r.type,packageId:r.packageId,packageName:PACKAGES[r.packageId].name,status:r.status,createdAt:Number.isSafeInteger(r.createdAt)?r.createdAt:0});
export function makeDashboardService({verifyAdministrator,listApplications,readApplication,readAgreement,readTracking,readRecognition,readRenewal}){
 if([verifyAdministrator,listApplications,readApplication,readAgreement,readTracking,readRecognition,readRenewal].some(f=>typeof f!=="function"))throw Error("Trusted dependencies required");
 async function admin(ctx){let uid;try{uid=await verifyAdministrator(ctx)}catch{}if(typeof uid!=="string"||!uid)fail("UNAUTHORIZED")}
 return {
  async list(ctx,input){
   await admin(ctx);only(input,["before"]);const before=input.before===undefined?null:key(input.before);
   const raw=await listApplications(before,51);
   if(!Array.isArray(raw)||raw.length>51)fail("INVALID_INPUT");
   const page=raw.slice(0,50);
   return {items:page.filter(x=>eligible(x.value)).map(x=>row(key(x.id),x.value)),nextBefore:raw.length>50?page.at(-1).id:null};
  },
  async detail(ctx,input){
   await admin(ctx);only(input,["applicationId"]);const id=key(input.applicationId),r=await readApplication(id);
   if(!eligible(r))fail("NOT_FOUND");
   const [a,t,b,n]=await Promise.all([readAgreement(id),readTracking(id),readRecognition(id),readRenewal(id)]);
   return {...row(id,r),agreement:a?{status:a.status,revision:a.revision,terms:a.terms}:null,tracking:t?{state:t.state,revision:t.revision}:null,recognition:b?{status:b.status,revision:b.revision,validUntil:b.validUntil,publicConsent:b.publicConsent===true}:null,renewal:n?{status:n.status,revision:n.revision,terms:n.terms}:null};
  }
 };
}
