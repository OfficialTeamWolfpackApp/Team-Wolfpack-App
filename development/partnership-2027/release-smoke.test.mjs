// Review-only release smoke test: local files, loopback HTTP, no production Firebase.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {createServer} from "node:http";
import {once} from "node:events";
import {execFileSync} from "node:child_process";
const {chromium}=createRequire(import.meta.url)("playwright");
const dir=path.dirname(fileURLToPath(import.meta.url));
const manifest=JSON.parse(await fs.readFile(path.join(dir,"enquiry-only-release-manifest.json"),"utf8"));
const expected="3ba2a3b030e7966ad2b22b9ff9d03517b2d658d2";
if(!process.argv[2])throw Error("Provide the separate release candidate worktree path");
const root=path.resolve(process.argv[2]);
const git=(...args)=>execFileSync("git",["-C",root,...args],{encoding:"utf8"}).trim();
assert.equal(git("rev-parse","HEAD"),expected,"Unexpected release commit");
assert.deepEqual(git("diff","--name-only",manifest.productionBaseCommit,"HEAD").split(/\r?\n/).sort(),[...manifest.files].sort());
assert.equal(git("status","--porcelain"),"","Release worktree must remain clean");
for(const p of manifest.files)await fs.access(path.join(root,p));
const form=await fs.readFile(path.join(root,"sponsorship-apply.html"),"utf8");
assert.match(form,/const LIVE_SUBMISSIONS_ENABLED=false;/);assert.match(form,/const SUBMISSION_URL='';/);assert.match(form,/const ENABLED_PROGRAMMES=\[\];/);
const sw=await fs.readFile(path.join(root,"service-worker.js"),"utf8");
const newCache="team-wolfpack-v34-partnership2027",oldCache="team-wolfpack-v33";
assert.ok(sw.includes('"'+newCache+'"'));
const pages=["sponsorship-application.html","sponsorship-packages.html","supporter-packages.html","creator-packages.html","brand-partner-packages.html","sponsorship-apply.html","partnership-recognition.html"];
const appFiles=[...sw.match(/const APP_FILES = \[([\s\S]*?)\];/)[1].matchAll(/"\.\/([^"]*)"/g)].map(x=>x[1]);
for(const p of pages)assert.ok(appFiles.includes(p));
const localWorker=sw.replace(/importScripts\(\s*"https:\/\/www\.gstatic\.com\/firebasejs\/12\.2\.1\/firebase-(?:app|messaging)-compat\.js"\s*\);/g,'importScripts("/mock-firebase.js");');
assert.equal((localWorker.match(/importScripts\("\/mock-firebase\.js"\);/g)||[]).length,2);
assert.ok(!localWorker.includes('importScripts(\n  "https:'));
const paths=new Set([...manifest.files,...appFiles.filter(Boolean),"index.html","icon-192.png","icon-512.png"]);
const mime={".html":"text/html; charset=utf-8",".js":"application/javascript",".mjs":"application/javascript",".json":"application/json",".png":"image/png",".webp":"image/webp",".mp3":"audio/mpeg"};
let blockedPath=null;const server=createServer(async(req,res)=>{try{
 const pathname=new URL(req.url,"http://localhost").pathname;
 if(pathname===blockedPath){res.destroy();return}
 if(pathname==="/preview-shell.html"){res.setHeader("Content-Type","text/html");return res.end("<!doctype html><title>Offline PWA test shell</title><p>Local development only</p>")}
 if(pathname==="/mock-firebase.js"){res.setHeader("Content-Type","application/javascript");return res.end("self.firebase={initializeApp(){},messaging(){return {onBackgroundMessage(){}}}};")}
 if(pathname==="/service-worker.js"){res.setHeader("Content-Type","application/javascript");res.setHeader("Cache-Control","no-store");return res.end(localWorker)}
 const name=pathname==="/"? "index.html":pathname.slice(1);if(!paths.has(name)){res.writeHead(404);return res.end()}
 const data=await fs.readFile(path.join(root,name));res.setHeader("Content-Type",mime[path.extname(name)]||"application/octet-stream");res.end(data)
 }catch{if(!res.headersSent)res.writeHead(404);res.end()}});
server.listen(0,"127.0.0.1");await once(server,"listening");const base="http://127.0.0.1:"+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 // Check actual public HTML without activating Firebase or a service worker.
 for(const [viewport,label] of [[{width:1280,height:900},"desktop"],[{width:390,height:844},"mobile"]]){
  const ctx=await browser.newContext({viewport,serviceWorkers:"block"});
  await ctx.route("**/*",route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  const page=await ctx.newPage();
  await page.goto(base+"/home.html");assert.ok(await page.locator('a[href="sponsorship-application.html"]').count()>0);
  await page.goto(base+"/sponsors.html");for(const id of ["sponsorshipPackages","supporterPackages","creatorPackages","brandPackages"])assert.equal(await page.locator("#"+id).count(),1);
  const links=["2027-bronze","2027-pack-member","2027-creator-connect","2027-product-partner"];
  for(const [i,p] of ["sponsorship-packages.html","supporter-packages.html","creator-packages.html","brand-partner-packages.html"].entries()){
   await page.goto(base+"/"+p);assert.equal(await page.locator('a[href^="sponsorship-apply.html?package=2027-"]').count(),4);
   await page.locator('a[href="sponsorship-apply.html?package='+links[i]+'"]').click();
   await page.waitForFunction(id=>document.getElementById("packageChoice")?.value===id,links[i]);assert.equal(await page.locator("#submitButton").isDisabled(),true);
  }
  await page.goto(base+"/partnership-recognition.html");assert.equal(await page.locator(".badges .badge").count(),16);
  await ctx.close();console.log("PASS: "+label+" candidate navigation, 16 package links, enquiry-only gate and badge catalogue.");
 }
 // Run actual cache logic with the external notification SDK replaced by an inert local stub.
 const ctx=await browser.newContext({serviceWorkers:"allow"});
 const page=await ctx.newPage();await page.goto(base+"/preview-shell.html");
 await page.evaluate(async old=>{const c=await caches.open(old);await c.put("/sponsorship-packages.html",new Response("old package page"))},oldCache);
 await page.evaluate(async()=>{await navigator.serviceWorker.register("/service-worker.js");await navigator.serviceWorker.ready});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const keys=await page.evaluate(()=>caches.keys());assert.ok(keys.includes(newCache));assert.ok(!keys.includes(oldCache));
 for(const p of pages){const found=await page.evaluate(async({cache,p})=>!!(await (await caches.open(cache)).match("/"+p)),{cache:newCache,p});assert.equal(found,true,p)}
 await page.goto(base+"/sponsorship-packages.html");assert.match(await page.locator("h1").innerText(),/2027 Business Sponsorship Packages/i);
 // Simulate a network failure for exactly this page; the installed worker must serve its newly cached HTML.
 blockedPath="/sponsorship-packages.html";
 await page.reload();assert.match(await page.locator("h1").innerText(),/2027 Business Sponsorship Packages/i);
 assert.equal(await page.locator('a[href^="sponsorship-apply.html?package=2027-"]').count(),4);
 await ctx.close();console.log("PASS: PWA worker activation, old cache removal, seven new public pages cached and offline fallback.");
 console.log("PASS: exact 26-file enquiry-only candidate; no production Firebase or notification SDK calls. Mock notification SDK used for local PWA test.");
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
