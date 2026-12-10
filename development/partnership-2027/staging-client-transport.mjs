// Staging-only browser transport; no network when disabled. Firebase SDK injected by caller.
const project="team-wolfpack-2027-staging";
const appId="1:201454842724:web:b88641ecf40f3cba3f4071";
const origins=new Set(["https://"+project+".web.app","https://"+project+".firebaseapp.com"]);
const endpoint="https://europe-west1-"+project+".cloudfunctions.net/partnership2027Staging";
const routes=new Set(["tracking/list","account/detail","account/history","profile/badge","dashboard/list","dashboard/detail","review/detail","review/decide","agreements/create","agreements/update","tracking/link","tracking/revoke","finance/create","finance/review","finance/summary","recognition/issue","recognition/update","recognition/private","renewals/preview","renewals/create","renewals/update","terms/list","terms/activate","tracking/own"]);
const fail=code=>Object.assign(new Error(code),{code});
const token=v=>typeof v==="string"&&v.length>0&&v.length<=8192&&!/\s/.test(v);
export function createStagingClient({enabled=false,baseUrl="",origin,auth,appCheck,getAppCheckToken,fetchImpl=globalThis.fetch}={}){
 let epoch=0;const active=new Set();
 function clear(){epoch++;for(const c of active)c.abort();active.clear()}
 async function call(route,body={}){
  if(enabled!==true||!origins.has(origin)||baseUrl!==endpoint||auth?.app?.options?.projectId!==project||auth?.app?.options?.appId!==appId||appCheck?.app!==auth.app)throw fail("CLIENT_DISABLED");
  if(!routes.has(route)||!body||Object.getPrototypeOf(body)!==Object.prototype)throw fail("INVALID_REQUEST");
  const user=auth.currentUser;if(!user?.emailVerified||!user.uid)throw fail("AUTH_REQUIRED");
  const json=JSON.stringify(body);if(new TextEncoder().encode(json).length>32768)throw fail("INVALID_REQUEST");
  const generation=epoch,controller=new AbortController();active.add(controller);
  const current=()=>{if(epoch!==generation||auth.currentUser!==user||!user.emailVerified)throw fail("SESSION_CHANGED")};
  const timer=setTimeout(()=>controller.abort(),20000);
  try{
   const [id,check]=await Promise.all([user.getIdToken(),getAppCheckToken(appCheck,false)]);current();
   if(controller.signal.aborted||!token(id)||!token(check?.token))throw fail("AUTH_UNAVAILABLE");
   const res=await fetchImpl(baseUrl+"/v1/"+route,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+id,"X-Firebase-AppCheck":check.token},body:json,signal:controller.signal,cache:"no-store",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"});
   current();const result=await res.json();current();
   if(!res.ok||result?.success!==true)throw fail(res.status===429?"RATE_LIMITED":res.status===503?"NOT_ENABLED":"REQUEST_FAILED");
   return result.data;
  }catch(e){throw fail(["SESSION_CHANGED","AUTH_UNAVAILABLE","RATE_LIMITED","NOT_ENABLED","REQUEST_FAILED"].includes(e?.code)?e.code:"REQUEST_FAILED")}
  finally{clearTimeout(timer);active.delete(controller)}
 }
 return Object.freeze({call,clear});
}
