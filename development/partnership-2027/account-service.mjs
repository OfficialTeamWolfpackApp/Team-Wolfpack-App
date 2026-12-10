// Owner-only projection. No account mutation, no financial or other private fields.
const fail=code=>{throw Object.assign(Error(code),{code})};
const key=v=>{if(typeof v!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(v)||["__proto__","constructor","prototype"].includes(v))fail("INVALID_ID");return v};
const choose=(v,allowed)=>allowed.includes(v)?v:null;
export function makeAccountService({getOwn,readRecognition,readRenewal}){
 if([getOwn,readRecognition,readRenewal].some(f=>typeof f!=="function"))throw Error("Trusted dependencies required");
 return {async detail(ctx,input){
  if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).some(k=>k!=="applicationId"))fail("INVALID_INPUT");
  const id=key(input.applicationId);
  const own=await getOwn(ctx,{applicationId:id});
  if(own?.applicationReference!==id)fail("NOT_FOUND");
  const [r,n]=await Promise.all([readRecognition(id),readRenewal(id)]);
  // Recheck ownership AND status after private reads to reduce stale projection races.
  const fresh=await getOwn(ctx,{applicationId:id});
  if(JSON.stringify(fresh)!==JSON.stringify(own))fail("CONFLICT");
  const recognition=r?.schemaVersion===2027&&r.applicationId===id&&r.packageId===own.packageId?choose(r.status,["issued","revoked"]):null;
  const renewal=n?.schemaVersion===2027&&n.applicationId===id?choose(n.status,["draft","offered","accepted","approved_pending_activation","declined","cancelled"]):null;
  return {...own,recognitionRecordStatus:recognition,renewalStatus:renewal};
 }};
}
