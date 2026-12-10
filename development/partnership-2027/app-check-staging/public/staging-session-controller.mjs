// SDK-independent session readiness checks. No token return, storage, or logging.
export function createSessionReadiness({auth,appCheck,getToken}){
 let epoch=0;const clear=()=>{epoch++};
 async function check(){
  const user=auth.currentUser,g=++epoch;
  const current=()=>{if(epoch!==g||auth.currentUser!==user)throw Error("SESSION_CHANGED")};
  if(!user)throw Error("AUTH_REQUIRED");
  await user.reload();current();
  if(!user.emailVerified)throw Error("EMAIL_VERIFICATION_REQUIRED");
  const [id,app]=await Promise.all([user.getIdToken(true),getToken(appCheck,false)]);current();
  if(typeof id!=="string"||!id||typeof app?.token!=="string"||!app.token)throw Error("TOKEN_UNAVAILABLE");
  return {ready:true};
 }
 return Object.freeze({check,clear});
}
