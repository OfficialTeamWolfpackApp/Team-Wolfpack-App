import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {once} from "node:events";
const require=createRequire(import.meta.url),{chromium}=require("playwright");
const files=new Set(["admin-dashboard-preview.html","admin-dashboard-preview.mjs","ledger.mjs"]);
const server=createServer(async(req,res)=>{const name=req.url.slice(1);if(!files.has(name)){res.writeHead(404).end();return}res.writeHead(200,{"Content-Type":name.endsWith(".html")?"text/html":"text/javascript"});res.end(await readFile(new URL(name,import.meta.url)))});
server.listen(0,"127.0.0.1");await once(server,"listening");let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:1280,height:800},{width:375,height:820}]){
  const page=await browser.newPage({viewport}),external=[];
  page.on("request",r=>{if(!r.url().startsWith("http://127.0.0.1:"))external.push(r.url())});
  await page.goto("http://127.0.0.1:"+server.address().port+"/admin-dashboard-preview.html");
  assert.equal(await page.locator("#dashboard").isVisible(),false);
  await page.locator("#enter").click();assert.equal(await page.locator(".record").count(),16);
  await page.locator("#programme").selectOption("personal");assert.equal(await page.locator(".record").count(),4);
  await page.locator("#status").selectOption("approved");assert.equal(await page.locator(".record").count(),1);
  await page.locator(".record").first().click();assert.match(await page.locator("#details").innerText(),/Signed \(fixture\)/);
  await page.locator("#search").fill("no such record");assert.equal(await page.locator(".record").count(),0);assert.equal(await page.locator("#details").innerText(),"");
  await page.locator("#exit").click();assert.equal(await page.locator("#dashboard").isVisible(),false);assert.equal(await page.locator(".record").count(),0);
  await page.locator("#enter").click();assert.equal(await page.locator(".record").count(),16);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(external,[]);
  await page.close();
 }
 console.log("PASS: dashboard desktop/mobile, all 16 fixtures, filters, detail, exit clearing, no external requests.");
}finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
