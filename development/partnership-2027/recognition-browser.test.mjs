// Offline browser regression for proposal-only recognition. No real Firebase or awards.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {createServer} from "node:http";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {once} from "node:events";
import {RECOGNITION,CERTIFICATES} from "./recognition.mjs";
const {chromium}=createRequire(import.meta.url)("playwright");
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");
const html=await fs.readFile(path.join(root,"admin-partnership-recognition.html"),"utf8");
const adminUid=html.match(/const admins=new Set\(\["([^"]+)"/)?.[1];assert.ok(adminUid);
const allowed=new Map([["/admin-partnership-recognition.html","text/html; charset=utf-8"],["/partnership-recognition.html","text/html; charset=utf-8"],["/development/partnership-2027/recognition.mjs","application/javascript"],["/icon-192.png","image/png"]]);
for(const name of ["business-certificate","personal-certificate","creator-certificate","brand-certificate","personal-badges","creator-badges","brand-badges"])allowed.set("/assets/recognition-2027/"+name+".webp","image/webp");
const server=createServer(async(req,res)=>{const name=new URL(req.url,"http://localhost").pathname;try{if(!allowed.has(name)){res.writeHead(404);return res.end()}const bytes=await fs.readFile(path.join(root,name.slice(1)));res.setHeader("Content-Type",allowed.get(name));res.end(bytes)}catch{res.writeHead(404);res.end()}});
server.listen(0,"127.0.0.1");await once(server,"listening");const base="http://127.0.0.1:"+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 async function setup(viewport,uid=null){
  const ctx=await browser.newContext({viewport,acceptDownloads:true,serviceWorkers:"block"});
  await ctx.route("**/*",async route=>{const u=new URL(route.request().url());if(u.origin===base)return route.continue();const mock=u.origin==="https://www.gstatic.com"&&({"firebase-app.js":"export const initializeApp=()=>({});","firebase-auth.js":"export const getAuth=()=>window.__fixture.auth;export function onAuthStateChanged(a,cb){window.__fixture.authChanged=cb;queueMicrotask(()=>cb(a.currentUser));}"}[u.pathname.split("/").pop()]);if(mock)return route.fulfill({contentType:"application/javascript",headers:{"Access-Control-Allow-Origin":"*"},body:mock});return route.abort()});
  await ctx.addInitScript(uid=>{window.__fixture={auth:{currentUser:uid?{uid}:null},prints:0};window.print=()=>{window.__fixture.prints++}},uid);
  return ctx;
 }
 for(const [viewport,label] of [[{width:1280,height:900},"desktop"],[{width:390,height:844},"mobile"]]){
  const ctx=await setup(viewport),page=await ctx.newPage();await page.goto(base+"/partnership-recognition.html");
  assert.deepEqual(await page.locator(".badges .badge b").allTextContents(),RECOGNITION.map(x=>x.name));
  assert.equal(await page.locator(".badges .badge small").count(),16);assert.ok((await page.locator(".badges .badge small").allTextContents()).every(t=>t==="Preview only"));
  assert.match(await page.locator(".notice").innerText(),/No badge or certificate is awarded/);
  for(const image of await page.locator("img.art").all()){await image.scrollIntoViewIfNeeded();await image.evaluate(img=>img.decode());assert.ok(await image.evaluate(img=>img.naturalWidth>0))}
  assert.equal(await page.locator("img.art").count(),7);
  await ctx.close();console.log("PASS: "+label+" public catalogue, all 16 package previews and seven artwork references.");
 }
 const ctx=await setup({width:1280,height:900},adminUid),page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));await page.goto(base+"/admin-partnership-recognition.html");
 await page.waitForFunction(()=>!document.getElementById("workspace").hidden);
 const fill=(id,v)=>page.locator("#"+id).fill(v),select=(id,v)=>page.locator("#"+id).selectOption(v);
 const prepare=()=>page.getByRole("button",{name:"Prepare draft"}).click();
 const download=async()=>{const [d]=await Promise.all([page.waitForEvent("download"),page.locator("#download").click()]);return JSON.parse(await fs.readFile(await d.path(),"utf8"))};
 for(const [i,r] of RECOGNITION.entries()){
  await select("programme",r.programme);await select("packageId",r.packageId);await fill("ref","SYN-AGR-"+i);await fill("certRef","SYN-CERT-"+i);await fill("name","Synthetic Recipient "+i);await fill("start","2027-01-01");await fill("end","2027-12-31");await page.locator("#verified").check();
  await page.locator("#consent").uncheck();await prepare();assert.equal(await page.locator("#preview").isVisible(),true);
  assert.equal(await page.locator("#certTitle").innerText(),CERTIFICATES[r.programme]);assert.equal(await page.locator("#certPackage").innerText(),r.name);assert.equal(await page.locator("#certName").innerText(),"Synthetic Recipient "+i);
  assert.match(await page.locator(".draft-mark").innerText(),/DRAFT — NOT ISSUED/);
  const out=await download();assert.equal(out.draft.status,"draft");assert.equal(out.draft.badgeId,r.badgeId);assert.equal(out.draft.certificateReference,"SYN-CERT-"+i);assert.equal(out.publicProfileProposal,null);
  assert.deepEqual(Object.keys(out).sort(),["draft","publicProfileProposal"]);
  assert.ok(!("role" in out.draft));assert.ok(!("email" in out.draft));
 }
 // A public display name is required only after explicit consent.
 await page.locator("#consent").check();assert.equal(await page.locator("#preview").isVisible(),false);assert.equal(await page.locator("#displayWrap").isVisible(),true);assert.equal(await page.locator("#displayName").getAttribute("required"),"");
 await prepare();assert.equal(await page.locator("#preview").isVisible(),false);
 await fill("displayName","Approved public name");await prepare();assert.equal(await page.locator("#preview").isVisible(),true);
 const permitted=await download();assert.deepEqual(Object.keys(permitted.publicProfileProposal).sort(),["badgeId","displayName","packageName","programme","status","validFrom","validUntil"].sort());assert.equal(permitted.publicProfileProposal.displayName,"Approved public name");assert.equal(permitted.publicProfileProposal.status,"draft");assert.match(await page.locator("#profileStatus").innerText(),/Not published/);
 await page.locator("#print").click();assert.equal(await page.evaluate(()=>window.__fixture.prints),1);
 await page.locator("#consent").uncheck();assert.equal(await page.locator("#preview").isVisible(),false);assert.equal(await page.locator("#displayName").inputValue(),"");await prepare();assert.equal((await download()).publicProfileProposal,null);
 await fill("end","2026-12-31");await prepare();assert.equal(await page.locator("#preview").isVisible(),false);assert.match(await page.locator("#message").innerText(),/End date precedes start date/);
 await fill("end","2027-12-31");await page.locator("#verified").uncheck();await prepare();assert.equal(await page.locator("#preview").isVisible(),false);
 await page.locator("#verified").check();await prepare();assert.equal(await page.locator("#preview").isVisible(),true);
 await page.evaluate(()=>{window.__fixture.auth.currentUser=null;window.__fixture.authChanged(null)});assert.equal(await page.locator("#workspace").isVisible(),false);assert.equal(await page.locator("#certName").innerText(),"");assert.equal(await page.locator("#name").inputValue(),"");
 assert.deepEqual(errors,[]);await ctx.close();
 const ordinary=await setup({width:390,height:844},"synthetic-member"),member=await ordinary.newPage();await member.goto(base+"/admin-partnership-recognition.html");await member.waitForFunction(()=>document.getElementById("authStatus").textContent.includes("sign-in required"));assert.equal(await member.locator("#workspace").isVisible(),false);await ordinary.close();
 console.log("PASS: all 16 private certificate/recognition drafts, consent required, approved display name only, consent withdrawal and date/review checks.");
 console.log("PASS: print invocation, sign-out clearing and non-admin gate. No real badge award, certificate issuance, public publication or Firebase calls.");
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
