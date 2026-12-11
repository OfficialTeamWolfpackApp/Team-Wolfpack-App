import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","supporter-account.html"),"utf8");
const code=html.match(/\/\* V48 SESSION CONTROLS START \*\/([\s\S]*?)\/\* V48 SESSION CONTROLS END \*\//)?.[1];
const state=html.match(/const sessionState=\{[^\n]+\};/)?.[0];assert.ok(code&&state);
assert.doesNotMatch(html.match(/<input id="rememberMe"[^>]*>/)[0],/\bchecked\b/);assert.doesNotMatch(html.match(/<input id="registerRememberMe"[^>]*>/)[0],/\bchecked\b/);
const elements=new Map(),events={},timers=[],calls=[];
function element(id){
 if(!elements.has(id)){const classes=new Set(),button={disabled:false};elements.set(id,{id,value:"",type:"password",checked:false,disabled:false,textContent:"",classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},querySelector:()=>button,setAttribute(){}})}
 return elements.get(id);
}
const auth={currentUser:null},status={textContent:""},user={uid:"fixture-a",emailVerified:true,email:"a@example.invalid",getIdToken:async()=>{}},other={...user,uid:"fixture-b"};
let persist=async()=>{},reset=async()=>{},reloadUser=async()=>{},signOutUser=async()=>{auth.currentUser=null},sync=async()=>true;
const ctx={auth,status,$:element,document:{querySelector:()=>null},window:{addEventListener:(n,f)=>events[n]=f},message:s=>status.textContent=s,readable:e=>"Fixture "+e.code,currentSavedName:"",entryFlow:false,location:{replace:()=>calls.push(["redirect"])},browserLocalPersistence:"local",browserSessionPersistence:"session",setPersistence:async(a,p)=>{calls.push(["persistence",p]);await persist()},signInWithEmailAndPassword:async(a,email,password)=>{calls.push(["signIn",email]);auth.currentUser=user;return {user}},createUserWithEmailAndPassword:async(a,email,password)=>{calls.push(["register",email]);auth.currentUser=user;return {user}},updateProfile:async()=>calls.push(["profile"]),sendEmailVerification:async()=>calls.push(["verify"]),sendPasswordResetEmail:async()=>{calls.push(["reset"]);await reset()},reload:()=>reloadUser(),trySync:()=>sync(),render:()=>calls.push(["render"]),watchProfile:()=>{},startActivity:()=>{},resetSecurityForms:()=>{},resetProfileEditor:()=>{},signOut:()=>signOutUser(),mode:()=>{},setTimeout:fn=>timers.push(fn)};
vm.createContext(ctx);vm.runInContext(state+"\n"+code,ctx);
const submit=id=>element(id).onsubmit({preventDefault(){},currentTarget:element(id)});
const login=(remember=false)=>{element("loginEmail").value="a@example.invalid";element("loginPassword").value="fixture";element("rememberMe").checked=remember;return submit("loginForm")};
let resolvePersist;persist=()=>new Promise(r=>resolvePersist=r);const pending=login();assert.equal(element("loginPassword").value,"");await login();assert.equal(calls.filter(x=>x[0]==="persistence").length,1);resolvePersist();await pending;assert.deepEqual(calls.slice(0,2),[["persistence","session"],["signIn","a@example.invalid"]]);
ctx.clearSessionIdentity(user);auth.currentUser=null;ctx.clearSessionIdentity(null);assert.equal(element("loginEmail").value,"");assert.equal(element("rememberMe").checked,false);
persist=async()=>{};await login(true);assert.equal(calls.filter(x=>x[0]==="persistence").at(-1)[1],"local");
auth.currentUser=null;element("displayName").value="Fixture";element("registerEmail").value="new@example.invalid";element("registerPassword").value="fixture-password";element("confirmRegisterPassword").value="fixture-password";await submit("registerForm");assert.equal(calls.filter(x=>x[0]==="persistence").at(-1)[1],"session");assert.equal(element("registerPassword").value,"");assert.equal(calls.filter(x=>x[0]==="verify").length,1);
auth.currentUser=null;element("loginEmail").value="unknown@example.invalid";reset=async()=>{throw {code:"auth/user-not-found"}};await element("resetPassword").onclick();assert.match(status.textContent,/If the address is registered/);await element("resetPassword").onclick();assert.equal(calls.filter(x=>x[0]==="reset").length,1);assert.equal(element("resetPassword").disabled,true);timers.shift()();assert.equal(element("resetPassword").disabled,false);
auth.currentUser=user;let reloadResolve;reloadUser=()=>new Promise(r=>reloadResolve=r);const refresh=ctx.checkVerification();assert.ok(element("refreshAccount").disabled&&element("verifyRefresh").disabled);auth.currentUser=other;reloadResolve();await refresh;assert.equal(calls.filter(x=>x[0]==="render").length,1);
auth.currentUser=user;reloadUser=async()=>{throw {code:"auth/user-token-expired"}};await ctx.checkVerification();assert.equal(auth.currentUser,null);assert.match(status.textContent,/session is no longer valid/);
auth.currentUser=user;signOutUser=async()=>{throw {code:"auth/network-request-failed"}};await ctx.signOutCurrentSession(element("signOut"));assert.equal(auth.currentUser,user);assert.match(status.textContent,/Unable to sign out/);
signOutUser=async()=>{auth.currentUser=null};await ctx.signOutCurrentSession(element("signOut"));assert.equal(auth.currentUser,null);assert.equal(status.textContent,"Signed out.");
ctx.clearSessionIdentity(user);element("newProfileBio").value="fixture";element("loginPassword").value="fixture";element("loginPassword").type="text";ctx.clearSessionIdentity(null);assert.equal(element("newProfileBio").value,"");assert.equal(element("loginPassword").value,"");assert.equal(element("loginPassword").type,"password");assert.ok(events.pagehide);
console.log("PASS: explicit persistence on login and registration, opt-in remembered sessions, credential clearing, duplicate and reset cooldown guards, stale refresh, terminal session handling and sign-out errors. Synthetic auth.");
if(process.argv.includes("--static"))process.exit(0);
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const mode=html.slice(html.indexOf("function mode(register,force=false)"),html.indexOf("const entryFlow="));
assert.ok(mode.includes("clearAuthPasswords"));
try{
 for(const width of [320,375,700,1280]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>'<script>const $=id=>document.getElementById(id);const auth={currentUser:null};const message=()=>{};'+state+code+mode+'</script></body>'));
  assert.equal(await page.locator("#rememberMe").isChecked(),false);await page.locator("#loginPassword").fill("fixture");await page.locator('[data-toggle-password="loginPassword"]').click();assert.equal(await page.locator("#loginPassword").getAttribute("type"),"text");
  await page.locator("#showRegister").click();assert.equal(await page.locator("#loginPassword").inputValue(),"");assert.equal(await page.locator("#loginPassword").getAttribute("type"),"password");assert.equal(await page.locator("#registerRememberMe").isChecked(),false);
  await page.locator("#registerPassword").fill("fixture-password");await page.locator("#showLogin").click();assert.equal(await page.locator("#registerPassword").inputValue(),"");
  const b=await page.locator("#rememberMe").boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=width+1);await page.close();
 }
 console.log("PASS: login/register switching, default persistence choice and password visibility reset at 320/375/700/1280. No real authentication.");
}finally{await browser.close()}
