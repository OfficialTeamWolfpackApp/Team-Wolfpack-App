// Bounded shared minute bucket, no raw UID, tokens or IP addresses saved.
import {createHash} from "node:crypto";
export function makeApiRateLimiter({transact,clock=Date.now,globalLimit=300,adminLimit=240,ownerLimit=40,publicLimit=40}){
 if(typeof transact!=="function"||typeof clock!=="function"||[globalLimit,adminLimit,ownerLimit,publicLimit].some(n=>!Number.isSafeInteger(n)||n<1||n>1000))throw Error("Invalid rate configuration");
 return async({role,uid})=>{
  if(!["admin","owner","public"].includes(role)||(role!=="public"&&(typeof uid!=="string"||!uid||uid.length>128)))throw Error("Invalid rate identity");
  const minute=Math.floor(clock()/60000);if(!Number.isSafeInteger(minute)||minute<0)throw Error("Invalid clock");
  // Combine authenticated roles to prevent one UID gaining separate buckets from owner routes.
  const bucket=role==="public"?"public":createHash("sha256").update(uid).digest("hex");
  const cap=role==="public"?publicLimit:role==="admin"?adminLimit:ownerLimit;
  const result=await transact(current=>{
   if(current&&(!Number.isSafeInteger(current.minute)||current.minute>minute))return undefined;
   const state=current?.minute===minute?current:{minute,total:0,buckets:{}};
   const count=state.buckets?.[bucket]??0;
   if(!Number.isSafeInteger(state.total)||state.total<0||state.total>=globalLimit||!Number.isSafeInteger(count)||count<0||count>=cap)return undefined;
   return {minute,total:state.total+1,buckets:{...(state.buckets||{}),[bucket]:count+1}};
  });
  return result?.committed===true;
 };
}
