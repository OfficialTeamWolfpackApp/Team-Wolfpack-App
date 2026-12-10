// Local test only. Explicit staging project quota attribution; never called by production.
const staging="team-wolfpack-2027-staging";
const endpoint="https://identitytoolkit.googleapis.com/v1/projects/"+staging+"/accounts:lookup";
const fail=code=>{throw Object.assign(Error(code),{code})};
export function makeStagingAuthLookup({verifySignature,readAccessToken,fetchImpl=fetch}){
 async function getUser(uid){
  if(typeof uid!=="string"||!uid||uid.length>128)fail("auth/invalid-uid");
  const access=readAccessToken();if(!access)fail("auth/missing-google-access");
  const res=await fetchImpl(endpoint,{method:"POST",headers:{Authorization:"Bearer "+access,"Content-Type":"application/json","x-goog-user-project":staging},body:JSON.stringify({localId:[uid]}),signal:AbortSignal.timeout(20000)});
  if(!res.ok){
   let reason="";try{const payload=await res.json();reason=payload.error?.details?.find(x=>typeof x.reason==="string")?.reason||payload.error?.status||""}catch{}
   const safe=["SERVICE_DISABLED","USER_PROJECT_DENIED","ACCESS_TOKEN_SCOPE_INSUFFICIENT","PERMISSION_DENIED","UNAUTHENTICATED","RESOURCE_EXHAUSTED","INVALID_ARGUMENT","CONSUMER_INVALID","BILLING_DISABLED"].includes(reason)?reason:"UNSPECIFIED";
   fail("lookup/HTTP_"+res.status+"_"+safe);
  }
  const data=await res.json(),u=data.users?.find(x=>x.localId===uid);
  if(!u)fail("auth/user-not-found");
  if(typeof u.validSince!=="string"||!/^\d+$/.test(u.validSince)||!Number.isSafeInteger(Number(u.validSince)))fail("auth/revocation-state-unavailable");
  return {uid:u.localId,email:u.email,emailVerified:u.emailVerified===true,disabled:u.disabled===true,validSince:Number(u.validSince)};
 }
 async function verifyIdToken(token,checkRevoked){
  if(checkRevoked!==true)fail("auth/revocation-check-required");
  const claims=await verifySignature(token);
  if(!Number.isSafeInteger(claims.auth_time)||!Number.isSafeInteger(claims.iat))fail("auth/invalid-token-time");
  const u=await getUser(claims.uid);
  if(u.disabled)fail("auth/user-disabled");
  if(claims.auth_time<u.validSince||claims.iat<u.validSince)fail("auth/id-token-revoked");
  if(!claims.email_verified||!u.emailVerified||typeof claims.email!=="string"||claims.email!==u.email)fail("auth/email-not-verified");
  return claims;
 }
 return {getUser,verifyIdToken};
}
