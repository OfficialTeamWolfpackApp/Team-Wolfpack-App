import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
const root=resolve(process.argv[2]||"."),names=["admin-login.html","supporter-account.html","sponsorship-apply.html"];
const pages=Object.fromEntries(await Promise.all(names.map(async n=>[n,await readFile(resolve(root,n),"utf8")])));
for(const [name,html] of Object.entries(pages)){assert.match(html,/<html\s+lang="en"/i,name);assert.match(html,/V49 MOBILE ACCESSIBILITY START/);assert.doesNotMatch(html.match(/<meta\b[^>]*name="viewport"[^>]*>/i)?.[0]||"",/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:[,\s"]|$)/i)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const strip=s=>s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number);
const lum=arr=>arr.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const configs=[
 ["admin-login.html","#loginForm","#email,#password,#loginButton,.home-link,.admin-remember","#email,#password,#loginButton"],
 ["supporter-account.html","#authPanel","#loginEmail,#loginPassword,#loginForm button,label:has(#rememberMe)","#loginEmail,#loginPassword,#loginForm button"],
 ["sponsorship-apply.html","main","#type,#packageChoice,#fullName,#email,#location,#bio,#downloadEnquiry,label:has(#contactConsent)","#type,#packageChoice,#fullName,#email,#location,#downloadEnquiry"]
];
async function bounds(page,selector,width,name){for(const item of await page.locator(selector).all()){if(!await item.isVisible())continue;const box=await item.boundingBox();assert.ok(box&&box.x>=-1&&box.x+box.width<=width+1&&box.height>=44,name+" "+selector+" "+width+" "+JSON.stringify(box));if(await item.evaluate(e=>e.matches("input:not([type=checkbox]),select,textarea")))assert.ok(await item.evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=16),name+" input font "+width)}}
async function labels(page,scope,name){const missing=await page.locator(scope+" input:not([type=hidden]),"+scope+" select,"+scope+" textarea").evaluateAll(els=>els.filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden"&&!e.disabled&&!e.closest("[hidden]")&&!e.labels?.length&&!e.getAttribute("aria-label")&&!e.getAttribute("aria-labelledby")).map(e=>e.id));assert.deepEqual(missing,[],name+" unlabelled form controls")}
async function focus(page,selector,name){for(const el of await page.locator(selector).all()){if(!await el.isVisible()||!await el.isEnabled())continue;await el.focus();assert.ok(await el.evaluate(e=>document.activeElement===e),name+" focus");await page.keyboard.press("Tab");await page.keyboard.press("Shift+Tab");assert.ok(await el.evaluate(e=>document.activeElement===e),name+" keyboard order");assert.ok(await el.evaluate(e=>{const style=getComputedStyle(e);return style.outlineStyle!=="none"&&parseFloat(style.outlineWidth)>=2}),name+" focus outline "+await el.getAttribute("id"))}}
try{
 for(const [width,height] of [[320,640],[375,812],[430,932],[768,1024],[1280,820],[667,375]]){
  for(const [name,scope,targets,keyboard] of configs){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:"reduce"});await page.route("**/*",r=>r.abort());
   await page.setContent(strip(pages[name]));
   await bounds(page,targets,width,name);await labels(page,scope,name);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" horizontal overflow "+width);
   await focus(page,keyboard,name);
   if(name==="admin-login.html"){
    for(const selector of [".login-subtitle",".form-label",".login-footer",".home-link",".admin-session-help",".admin-remember"]){const el=page.locator(selector).first(),color=await el.evaluate(e=>getComputedStyle(e).color);assert.ok(ratio(rgb(color),[30,30,30])>=4.5,selector+" contrast "+color)}
    const input=page.locator("#email"),colors=await input.evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]);assert.ok(ratio(rgb(colors[0]),rgb(colors[1]))>=4.5);
    assert.equal(await page.locator("#adminRememberMe").isChecked(),false);
   }
   if(name==="supporter-account.html"){
    await page.evaluate(()=>{document.querySelector("#loginForm").classList.add("hidden");document.querySelector("#registerForm").classList.remove("hidden")});
    await bounds(page,"#displayName,#registerEmail,#registerPassword,#confirmRegisterPassword,#registerForm button,label:has(#registerRememberMe)",width,name+" registration");await labels(page,"#registerForm",name+" registration");
   }
   await page.close();
  }
 }
 console.log("PASS: key sign-in, registration and enquiry form labels, 44px touch areas, 16px fields, visible keyboard focus, no horizontal overflow and targeted administrator text contrast at 320/375/430/768/1280 and 667x375 landscape; no live requests or account actions.");
}finally{await browser.close()}
