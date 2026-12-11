import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","supporter-profile.html"),"utf8");
const menu=html.match(/\/\/ WOLFPACK PUBLIC MENU START([\s\S]*?)\/\/ WOLFPACK PUBLIC MENU END/)?.[1];
const start=html.indexOf("const badgeCatalog="),end=html.indexOf("</script>",start);
assert.ok(menu&&start>=0&&end>start);
const logic=html.slice(start,end);new vm.Script(menu);new vm.Script(logic);
assert.ok(html.includes('id="publicProfileContent" hidden'));
if(process.argv.includes("--static")){console.log("PASS: public profile and menu script syntax.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const fixture=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
const mock=(mode)=>`const uid="SyntheticOwner123",db={},storage={},$=id=>document.getElementById(id);
const ref=(_,path)=>path,storageRef=ref,getDownloadURL=async()=>{throw Error("no photo")};
const get=async path=>{
 let data=null;
 if(path.startsWith("publicSupporterProfiles/")){
  if("${mode}"==="error")throw Error("PRIVATE_ERROR_DETAIL");
  if("${mode}"!=="missing")data={name:"Synthetic Wolfpack Supporter",location:"",bio:"<b>Public biography</b>",email:"PRIVATE_EMAIL",password:"PRIVATE_PASSWORD",facebook:"https://www.facebook.com/example",instagram:"https://notinstagram.com/example",tiktok:"javascript:alert(1)",youtube:"https://youtu.be/example"};
 }else if(path.startsWith("memberBadges/"))data={awarded:{loyal_supporter:true,manager:false}};
 else if(path.startsWith("memberFeaturedBadges/"))data={0:"loyal_supporter",1:"manager"};
 else if(path==="updates")data={one:{},unpublished:{published:false}};
 else if(path.startsWith("updateLikes/"))data=true;
 else if(path.startsWith("updateComments/")){if("${mode}"==="partial")throw Error("no read");data={a:{uid,message:"PRIVATE_COMMENT"}}}
 return {exists:()=>data!==null,val:()=>data};
};`;
try{
 for(const width of [1280,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const show=async mode=>{await page.setContent(fixture.replace(/<\/body>/i,"<script>(()=>{"+menu+"\n"+mock(mode)+"\n"+logic+"\n})();</script></body>"));};
  await show("valid");
  await page.locator("#publicProfileContent").waitFor({state:"visible"});
  await page.waitForFunction(()=>document.querySelector("#comments").textContent==="1");
  assert.equal(await page.locator("#name").textContent(),"Synthetic Wolfpack Supporter");
  assert.equal(await page.locator("#publicDetails").isVisible(),false);
  assert.equal(await page.locator("#publicBio").textContent(),"<b>Public biography</b>");
  assert.equal(await page.locator("#socialLinks a").count(),2);
  assert.equal(await page.locator("#featuredBadges .award").count(),1);
  assert.equal(await page.locator("#officialBlock").isVisible(),false);
  assert.doesNotMatch(await page.locator("body").innerText(),/PRIVATE_EMAIL|PRIVATE_PASSWORD|PRIVATE_COMMENT/);
  const trigger=page.locator("#menuButton"),drawer=page.locator("#sideMenu"),close=page.locator("#closeMenu");
  assert.ok(await drawer.evaluate(e=>e.inert));await trigger.click();
  assert.ok(await close.evaluate(e=>e===document.activeElement));
  assert.ok(await page.locator(".profile-background").evaluate(e=>e.inert));
  await page.keyboard.press("Shift+Tab");assert.ok(await drawer.evaluate(e=>e.contains(document.activeElement)));
  await page.keyboard.press("Tab");assert.ok(await close.evaluate(e=>e===document.activeElement));
  await page.keyboard.press("Escape");assert.ok(await trigger.evaluate(e=>e===document.activeElement));
  await show("missing");await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("not activated"));
  assert.equal(await page.locator("#publicProfileContent").isVisible(),false);
  await show("error");await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("Unable"));
  assert.equal(await page.locator("#publicProfileContent").isVisible(),false);
  assert.doesNotMatch(await page.locator("#status").textContent(),/PRIVATE_ERROR_DETAIL/);
  await show("partial");await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("temporarily unavailable"));
  assert.ok(await page.locator("#publicProfileContent").isVisible());
  assert.equal(await page.locator("#likes").textContent(),"—");
  await page.close();
 }
 console.log("PASS: public profile at 1280/375/320, valid/missing/error/partial states, public field allowlist, safe social URLs, awarded-only badges, private field exclusion and accessible menu. Synthetic SDK; no network.");
}finally{await browser.close()}
