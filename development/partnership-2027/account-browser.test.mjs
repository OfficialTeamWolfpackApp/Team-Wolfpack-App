import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {once} from "node:events";
const require=createRequire(import.meta.url),{chromium}=require("playwright");
const files=new Set(["my-partnership-preview.html","my-partnership-preview.mjs"]);
const fixtures={"fixture-one":{applicationReference:"SYN-ONE",programme:"personal",packageId:"2027-pack-member",packageName:"Pack Member",status:"agreement_signed"},"fixture-two":{applicationReference:"SYN-TWO",programme:"business",packageId:"2027-bronze",packageName:"Bronze Sponsor",status:"under_review"}};
let revoked=false;
const server=createServer(async(req,res)=>{
 const name=req.url.slice(1);
 if(files.has(name)){res.writeHead(200,{"Content-Type":name.endsWith(".html")?"text/html":"text/javascript"});res.end(await readFile(new URL(name,import.meta.url)));return}
 if(!["api/v1/tracking/list","api/v1/account/detail"].includes(name)||req.method!=="POST"){res.writeHead(404).end();return}
 let data="";for await(const chunk of req)data+=chunk;const body=JSON.parse(data),fixture=fixtures[(req.headers.authorization||"").slice(7)];
 const ok=fixture&&req.headers["x-firebase-appcheck"]==="synthetic-preview"&&(!name.endsWith("detail")||(!revoked&&body.applicationId===fixture.applicationReference));
 res.writeHead(ok?200:404,{"Content-Type":"application/json","Cache-Control":"no-store"});
 res.end(JSON.stringify(ok?{success:true,data:name.endsWith("list")?(revoked?[]:[fixture]):{...fixture,recognitionRecordStatus:"issued",renewalStatus:"approved_pending_activation"}}:{success:false,error:"NOT_FOUND"}));
});
server.listen(0,"127.0.0.1");await once(server,"listening");let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:1280,height:800},{width:375,height:820}]){
  revoked=false;const page=await browser.newPage({viewport}),external=[];
  page.on("request",r=>{if(!r.url().startsWith("http://127.0.0.1:"))external.push(r.url())});
  await page.goto("http://127.0.0.1:"+server.address().port+"/my-partnership-preview.html");
  assert.equal(await page.locator("#area").isVisible(),false);
  await page.locator("#enter").click();await page.locator(".record").waitFor();assert.equal(await page.locator(".record").count(),1);
  await page.locator(".record").click();await page.getByText("approved pending activation",{exact:true}).waitFor();
  assert.match(await page.locator("#selected").innerText(),/SYN-ONE/);
  revoked=true;await page.locator(".record").click();await page.getByText("This application is no longer available. Refresh your list.").waitFor();assert.equal(await page.locator("#details").innerText(),"");
  await page.locator("#refresh").click();await page.getByText("No linked applications.").waitFor();assert.equal(await page.locator(".record").count(),0);
  await page.locator("#exit").click();assert.equal(await page.locator("#area").isVisible(),false);
  revoked=false;await page.locator("#account").selectOption("fixture-two");await page.locator("#enter").click();await page.locator(".record").waitFor();await page.locator(".record").click();await page.getByText("Bronze Sponsor • SYN-TWO",{exact:true}).waitFor();assert.equal(await page.getByText("SYN-ONE",{exact:false}).count(),0);
  await page.locator("#exit").click();assert.equal(await page.locator("#details").innerText(),"");assert.equal(await page.locator(".record").count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(external,[]);await page.close();
 }
 console.log("PASS: desktop/mobile synthetic account sign-in preview, owner list/detail, revoked access, refresh, sign-out clearing and no external requests.");
}finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
