import {createStagingClient} from "./staging-client-transport.mjs";
import {mountDashboard} from "./partnership-dashboard.mjs";
import {createSessionReadiness} from "./staging-session-controller.mjs";
const $=id=>document.getElementById(id),project="team-wolfpack-2027-staging",appId="1:201454842724:web:b88641ecf40f3cba3f4071";
const status=t=>$("status").textContent=t;
let auth,sdk,client,readiness,dashboard,epoch=0,busy=false;
function clear(){epoch++;dashboard?.clear();client?.clear();readiness?.clear();$("identity").textContent="";$("check").textContent="";$("password").value="";}
function render(user){clear();$("login").hidden=!!user;$("session").hidden=!user;$("identity").textContent=user?"Signed in to the staging project.":"";$("check").textContent=user?.emailVerified?"Email verified. Check session readiness.":user?"Email verification required.":""}
function sync(){for(const id of ["enter","verify","gate"])$(id).disabled=busy||!auth}
async function run(fn){if(busy||!auth)return;busy=true;sync();try{await fn()}finally{busy=false;sync()}}
try{
 if(location.protocol!=="https:"||![project+".web.app",project+".firebaseapp.com"].includes(location.hostname))throw Error("Wrong domain");
 const r=await fetch("./staging-config.json",{cache:"no-store",redirect:"error"});if(!r.ok)throw Error("Missing config");
 const {firebaseConfig,siteKey}=await r.json();if(firebaseConfig?.projectId!==project||firebaseConfig?.appId!==appId||typeof siteKey!=="string"||!siteKey)throw Error("Wrong config");
 const [appSdk,authSdk,checkSdk]=await Promise.all(["firebase-app.js","firebase-auth.js","firebase-app-check.js"].map(f=>import("https://www.gstatic.com/firebasejs/10.14.1/"+f)));
 const app=appSdk.initializeApp(firebaseConfig);
 sdk=authSdk;auth=sdk.initializeAuth(app,{persistence:sdk.inMemoryPersistence});
 const appCheck=checkSdk.initializeAppCheck(app,{provider:new checkSdk.ReCaptchaEnterpriseProvider(siteKey),isTokenAutoRefreshEnabled:false});
 client=createStagingClient({enabled:false,baseUrl:"",origin:location.origin,auth,appCheck,getAppCheckToken:checkSdk.getToken});
 readiness=createSessionReadiness({auth,appCheck,getToken:checkSdk.getToken});
 dashboard=mountDashboard($("dashboard"),client);
 sdk.onAuthStateChanged(auth,user=>{render(user);status(user?"Staging sign-in complete.":"Ready for a staging test account.");sync()});
 sync();
}catch{auth=null;status("Setup blocked. Confirm the staging domain and configuration.");sync()}
$("form").addEventListener("submit",e=>{e.preventDefault();run(async()=>{const email=$("email").value.trim(),password=$("password").value;$("password").value="";try{await sdk.signInWithEmailAndPassword(auth,email,password)}catch{status("Sign-in failed. Check the dedicated staging account.")}})});
$("verify").addEventListener("click",()=>run(async()=>{const g=epoch;$("check").textContent="Checking…";try{await readiness.check();if(g===epoch)$("check").textContent="Verified email, Firebase ID token and App Check token obtained. No server verification or API request performed."}catch(e){if(g===epoch)$("check").textContent=e.message==="EMAIL_VERIFICATION_REQUIRED"?"Verify the test account email, then retry.":"Session readiness unavailable."}}));
$("gate").addEventListener("click",()=>run(async()=>{const g=epoch;try{await client.call("tracking/list",{});if(g===epoch)status("Unexpected gate response; stop testing.")}catch(e){if(g===epoch)status(e.code==="CLIENT_DISABLED"?"PASS: API gate closed. No network request made.":"Gate check unavailable.")}}));
$("exit").addEventListener("click",async()=>{clear();$("session").hidden=true;try{await sdk.signOut(auth);$("email").value="";status("Signed out and cleared.")}catch{status("Sign-out failed. Close this tab.")}});
window.addEventListener("pagehide",clear);
