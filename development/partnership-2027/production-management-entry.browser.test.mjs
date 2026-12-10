import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {once} from "node:events";
const require=createRequire(import.meta.url),{chromium}=require("playwright");
const candidate=await readFile(new URL("./production-management-entry.candidate.html",import.meta.url));
const entry="/partnership-management.html";
const targets=["/admin-sponsorship-enquiries.html","/admin-partnership-ledger.html"];
// Local destination stubs validate the links, not the existing production pages.
const server=createServer((req,res)=>{
 if(req.method!=="GET"){res.writeHead(405).end();return}
 if(req.url===entry){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}).end(candidate);return}
 if(targets.includes(req.url)){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}).end("<!doctype html><title>Local navigation stub</title><h1>Local navigation stub</h1>");return}
 res.writeHead(404).end();
});
server.listen(0,"127.0.0.1");await once(server,"listening");
const origin="http://127.0.0.1:"+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [1280,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  const external=[],unexpected=[],errors=[];
  page.on("pageerror",e=>errors.push(String(e)));
  await page.route("**/*",async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin){external.push(url.origin);await route.abort();return}
   if(![entry,...targets,"/favicon.ico"].includes(url.pathname)||route.request().method()!=="GET"){unexpected.push(url.pathname);await route.abort();return}
   await route.continue();
  });
  await page.goto(origin+entry);
  assert.match(await page.locator("h1").innerText(),/PARTNERSHIP MANAGEMENT/);
  assert.equal(await page.locator(".state").count(),6);
  for(const card of await page.locator(".state").all()){
   assert.equal(await card.isVisible(),true);
   assert.equal(await card.innerText(),"Unavailable — hosted API not enabled");
  }
  assert.equal(await page.locator("script,form,input,button,iframe").count(),0);
  assert.deepEqual(await page.locator("a").evaluateAll(links=>links.map(a=>a.getAttribute("href"))),targets.map(t=>t.slice(1)));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  for(let i=0;i<targets.length;i++){
   await page.locator("a").nth(i).focus();
   await page.keyboard.press("Enter");
   await page.waitForURL(origin+targets[i]);
   assert.equal(await page.locator("h1").innerText(),"Local navigation stub");
   await page.goBack();await page.waitForURL(origin+entry);
  }
  assert.deepEqual(external,[]);assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log("PASS: management entry desktop and mobile (1280/375/320), six closed features, keyboard navigation to local stubs, no external requests or forms. No production access.");
}finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
