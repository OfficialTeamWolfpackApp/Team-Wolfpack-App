import {createStagingClient} from "./staging-client-transport.mjs";
const project="team-wolfpack-2027-staging",appid="1:201454842724:web:b88641ecf40f3cba3f4071";
export async function mountManagementSession({open,close}){
 const $=id=>document.getElementById(id),status=t=>$("sessionStatus").textContent=t;
 let auth,sdk,client,epoch=0,busy=false;
 const clear=()=>{epoch++;client?.clear();close();$("stagePassword").value="";$("area").hidden=true};
 const signedOut=()=>{clear();$("login").hidden=false;$("enter").hidden=false;$("exit").hidden=true};
 $("enter").disabled=true;
 try{
  if(location.protocol!=="https:"||![project+".web.app",project+".firebaseapp.com"].includes(location.hostname))throw Error("DOMAIN");
  const response=await fetch("./staging-config.json",{cache:"no-store",redirect:"error"});
  if(!response.ok)throw Error("CONFIG");
  const {firebaseConfig,siteKey}=await response.json();if(firebaseConfig?.projectId!==project||firebaseConfig?.appId!==appid||typeof siteKey!=="string"||!siteKey)throw Error("CONFIG");
  const [appSdk,authSdk,checkSdk]=await Promise.all(["firebase-app.js","firebase-auth.js","firebase-app-check.js"].map(f=>import("https://www.gstatic.com/firebasejs/10.14.1/"+f)));
  sdk=authSdk;const app=appSdk.initializeApp(firebaseConfig);
  auth=sdk.initializeAuth(app,{persistence:sdk.inMemoryPersistence});
  const appCheck=checkSdk.initializeAppCheck(app,{provider:new checkSdk.ReCaptchaEnterpriseProvider(siteKey),isTokenAutoRefreshEnabled:false});
  // No configurable client gate or endpoint yet. Activation requires a separate reviewed release.
  client=createStagingClient({enabled:false,baseUrl:"",origin:location.origin,auth,appCheck,getAppCheckToken:checkSdk.getToken});
  await new Promise(resolve=>{let initial=true;sdk.onAuthStateChanged(auth,user=>{if(!user)signedOut();if(initial){initial=false;resolve()}})});
  $("enter").disabled=false;status("Ready for a dedicated staging account.");
 }catch{status("Setup blocked. Check staging configuration.");return {call:async()=>{throw Error("CLIENT_DISABLED")}}}
 $("enter").addEventListener("click",async()=>{
  if(busy||auth.currentUser)return;busy=true;$("enter").disabled=true;const g=++epoch;
  const email=$("stageEmail").value.trim(),password=$("stagePassword").value;$("stagePassword").value="";
  try{const {user}=await sdk.signInWithEmailAndPassword(auth,email,password);if(epoch!==g)return;
   $("login").hidden=true;$("exit").hidden=false;await user.reload();if(epoch!==g)return;
   if(!user.emailVerified){status("Verified test email required.");return}
   // Server authorization is mandatory prior to showing any management form.
   await client.call("dashboard/list",{});if(epoch!==g)return;open();status("Administrator access verified by server.");
  }catch(e){if(epoch===g)status(e.code==="CLIENT_DISABLED"?"PASS: management access remains closed. No API request made.":"Sign-in or administrator access unavailable.")}
  finally{busy=false;$("enter").disabled=false}
 });
 $("exit").addEventListener("click",async()=>{clear();$("exit").hidden=true;try{await sdk.signOut(auth);signedOut();$("stageEmail").value="";status("Signed out and cleared.")}catch{status("Sign-out failed. Close this tab.")}});
 window.addEventListener("pagehide",()=>{clear()});
 return {call:(route,body)=>client.call(route,body)};
}
