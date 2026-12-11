import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","supporter-account.html"),"utf8");
const overview=html.match(/\/\* V48 ACCOUNT OVERVIEW START \*\/([\s\S]*?)\/\* V48 ACCOUNT OVERVIEW END \*\//)?.[1];
assert.ok(overview);assert.match(html,/function render\(user\)\{renderAccountOverview\(user\)/);
const el=()=>({textContent:"",classList:{toggle(){} }}),elements=Object.fromEntries(["profileEmail","accountEmailStatus","accountSessionState"].map(id=>[id,el()]));
const ctx={$:id=>elements[id]};vm.createContext(ctx);vm.runInContext(overview,ctx);
ctx.renderAccountOverview({emailVerified:true,email:"fixture@example.invalid"});assert.equal(elements.profileEmail.textContent,"fixture@example.invalid");assert.match(elements.accountEmailStatus.textContent,/Verified/);
ctx.renderAccountOverview({emailVerified:false,email:"unverified@example.invalid"});assert.equal(elements.profileEmail.textContent,"—");assert.match(elements.accountEmailStatus.textContent,/required/);
ctx.renderAccountOverview(null);assert.equal(elements.profileEmail.textContent,"—");assert.equal(elements.accountSessionState.textContent,"Not signed in");
assert.match(html,/profilePanel"[^>]*>/);assert.match(html,/profilePane-settings/);assert.match(html,/does not change your profile visibility/);assert.match(html,/id="changePasswordForm"/);assert.match(html,/id="changeEmailForm"/);
assert.doesNotMatch(overview,/set\(|update\(|fetch\(|localStorage|sessionStorage/);
console.log("PASS: verified account summary, unverified and signed-out clearing, privacy guidance and preserved account controls.");
if(process.argv.includes("--static"))process.exit(0);
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const tabs=html.match(/\/\/ WOLFPACK PROFILE TABS START([\s\S]*?)\/\/ WOLFPACK PROFILE TABS END/)?.[1];assert.ok(tabs);
try{
 for(const width of [320,375,700,1280]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.abort());
  // Run only the existing tab controller and read-only overview with synthetic account data.
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>'<script>const $=id=>document.getElementById(id);'+overview+tabs+'window.fixtureOverview=renderAccountOverview;</script></body>'));
  assert.equal(await page.locator("#profilePanel").isVisible(),false);
  await page.locator("#profilePanel").evaluate(e=>e.classList.remove("hidden"));
  await page.evaluate(()=>{document.getElementById("authPanel").classList.add("hidden");fixtureOverview({emailVerified:true,email:"very.long.fixture.email@example.invalid"})});
  await page.locator("#profileTab-settings").click();
  assert.equal(await page.locator("#profileEmail").textContent(),"very.long.fixture.email@example.invalid");
  assert.equal(await page.locator("#accountPrivacyGuideTitle").isVisible(),true);
  for(const item of await page.locator(".account-overview-grid > div,.account-privacy-grid > div,#refreshAccount,#signOut").all()){const b=await item.boundingBox();assert.ok(b&&b.x>=-1&&b.x+b.width<=width+1,"settings overflow "+width)}
  await page.evaluate(()=>fixtureOverview(null));assert.equal(await page.locator("#profileEmail").textContent(),"—");
  await page.close();
 }
 console.log("PASS: account overview settings, signed-out gate and privacy cards at 320/375/700/1280. Synthetic account; no Firebase.");
}finally{await browser.close()}
