import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","supporter-account.html"),"utf8");
const code=html.match(/\/\* V48 SENSITIVE ACCOUNT CONTROLS START \*\/([\s\S]*?)\/\* V48 SENSITIVE ACCOUNT CONTROLS END \*\//)?.[1];
const declarations=html.match(/const securityForms=\{[^\n]+\};\nconst securityState=\{[^\n]+\};/)?.[0];assert.ok(code&&declarations);
const user={uid:"fixture-a",email:"a@example.invalid",emailVerified:true,providerData:[{providerId:"password"}]},other={...user,uid:"fixture-b",email:"b@example.invalid"};
const auth={currentUser:user},calls=[],events={};
let reauth=async()=>{},change=async()=>{};
const elements=new Map();
function element(id){
 if(!elements.has(id)){
  const classes=new Set(id.endsWith("Form")?["hidden"]:[]),attrs={},button={disabled:false};
  elements.set(id,{value:"",textContent:"",disabled:false,focused:false,attrs,button,classList:{contains:x=>classes.has(x),add:x=>classes.add(x),remove:x=>classes.delete(x)},setAttribute:(k,v)=>attrs[k]=v,focus(){this.focused=true},reset(){},querySelector:()=>button});
 }return elements.get(id);
}
const ctx={auth,$:element,window:{addEventListener:(name,fn)=>events[name]=fn},EmailAuthProvider:{credential:(email,password)=>({email,password})},reauthenticateWithCredential:async(u,cred)=>{calls.push(["reauth",u.uid,cred.email]);return reauth(u,cred)},updatePassword:async(u,value)=>{calls.push(["password",u.uid,value]);return change()},verifyBeforeUpdateEmail:async(u,value)=>{calls.push(["email",u.uid,value]);return change()},readable:e=>"Fixture error "+e.code};
vm.createContext(ctx);vm.runInContext(declarations+"\n"+code,ctx);
const fields=(kind,values)=>{const ids=kind==="password"?["securityPassword","securityNewPassword","securityConfirmPassword"]:["securityEmailPassword","securityNewEmail","securityConfirmEmail"];ids.forEach((id,i)=>element(id).value=values[i]);return ids};
const submit=kind=>ctx.submitSecurityChange({preventDefault(){}},kind);
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
ctx.toggleSecurityForm("password");const pass=fields("password",["old-fixture","new-fixture","different"]);await submit("password");assert.equal(calls.length,0);assert.match(element("securityStatus").textContent,/do not match/);
ctx.toggleSecurityForm("email");assert.ok(pass.every(id=>element(id).value===""));assert.equal(element("changePasswordBtn").attrs["aria-expanded"],"false");
fields("email",["old-fixture","new@example.invalid","typo@example.invalid"]);await submit("email");assert.equal(calls.length,0);assert.match(element("securityStatus").textContent,/do not match/);
fields("email",["old-fixture","new@example.invalid","new@example.invalid"]);await submit("email");assert.deepEqual(calls.map(x=>x[0]),["reauth","email"]);assert.match(element("securityStatus").textContent,/Verification link sent/);
ctx.toggleSecurityForm("password");fields("password",["old-fixture","new-fixture","new-fixture"]);let pending=deferred();reauth=()=>pending.promise;const first=submit("password");assert.ok(pass.every(id=>element(id).value===""&&element(id).disabled));await submit("password");assert.equal(calls.filter(x=>x[0]==="reauth").length,2);
auth.currentUser=other;ctx.resetSecurityForms();pending.resolve();await first;assert.equal(calls.filter(x=>x[0]==="password").length,0);assert.equal(element("securityStatus").textContent,"");
auth.currentUser=user;ctx.toggleSecurityForm("password");fields("password",["old-fixture","new-fixture","new-fixture"]);pending=deferred();reauth=()=>pending.promise;const closed=submit("password");ctx.cancelSecurityForm("password");pending.resolve();await closed;assert.equal(calls.filter(x=>x[0]==="password").length,0);
ctx.toggleSecurityForm("password");fields("password",["old-fixture","new-fixture","new-fixture"]);reauth=async()=>{throw {code:"auth/invalid-credential"}};await submit("password");assert.match(element("securityStatus").textContent,/incorrect/);assert.ok(pass.every(id=>element(id).value===""&&!element(id).disabled));
fields("password",["old-fixture","new-fixture","new-fixture"]);reauth=async()=>{};await submit("password");assert.deepEqual(calls.filter(x=>x[0]==="password"),[["password","fixture-a","new-fixture"]]);assert.match(element("securityStatus").textContent,/updated successfully/);
ctx.toggleSecurityForm("password");fields("password",["old-fixture","new-fixture","new-fixture"]);pending=deferred();const started=deferred();change=()=>{started.resolve();return pending.promise};const issued=submit("password");await started.promise;auth.currentUser=null;ctx.resetSecurityForms();pending.resolve();await issued;assert.equal(element("securityStatus").textContent,"");
assert.match(html,/onAuthStateChanged\(auth,user=>\{\s*resetSecurityForms\(\)/);assert.match(html,/if\(name!=="settings"&&typeof resetSecurityForms/);assert.ok(events.pagehide);
console.log("PASS: sensitive form clearing, explicit confirmation, duplicate prevention, stale account and cancelled reauthentication requests, failed and successful credential checks, and verification-only email change. Synthetic fixtures.");
if(process.argv.includes("--static"))process.exit(0);
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const tabs=html.match(/\/\/ WOLFPACK PROFILE TABS START([\s\S]*?)\/\/ WOLFPACK PROFILE TABS END/)?.[1];
try{
 for(const width of [320,375,700,1280]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.abort());
  const fixture='const $=id=>document.getElementById(id);const auth={currentUser:null};'+declarations+code+tabs;
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>'<script>'+fixture+'</script></body>'));
  await page.evaluate(()=>{document.getElementById("profilePanel").classList.remove("hidden");document.getElementById("authPanel").classList.add("hidden")});
  await page.locator("#profileTab-settings").click();await page.locator("#changePasswordBtn").click();
  assert.equal(await page.locator("#changePasswordBtn").getAttribute("aria-expanded"),"true");
  await page.locator("#securityPassword").fill("fixture-only");await page.locator("#changeEmailBtn").click();assert.equal(await page.locator("#securityPassword").inputValue(),"");assert.equal(await page.locator("#changeEmailForm").isVisible(),true);
  await page.locator("#securityNewEmail").fill("fixture@example.invalid");await page.locator("#securityConfirmEmail").fill("fixture@example.invalid");
  for(const input of await page.locator("#changeEmailForm input").all()){const b=await input.boundingBox();assert.ok(b&&b.x>=-1&&b.x+b.width<=width+1)}
  await page.locator("#profileTab-profile").click();await page.locator("#profileTab-settings").click();assert.equal(await page.locator("#changeEmailForm").isVisible(),false);assert.equal(await page.locator("#securityNewEmail").inputValue(),"");
  await page.close();
 }
 console.log("PASS: sensitive form toggling and tab-leave clearance at 320/375/700/1280. No real account actions.");
}finally{await browser.close()}
