import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createServer} from "node:http";
import {once} from "node:events";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)("playwright");
const dir=resolve(process.argv[2]||".");
const specs=[
 ["home.html","team-wolfpack-banner-new.png","team-wolfpack-banner-new",2046],
 ["pack.html","pack-banner.jpeg","pack-banner",1440],
 ["mrs-wolfie.html","mrs-wolfie-banner.png","mrs-wolfie-banner",1983],
 ["sponsors.html","sponsors-banner.png","sponsors-banner",2048],
 ["fights.html","fights-banner.png","fights-banner",1672],
 ["merch.html","merch-banner.png","merch-banner",2048],
 ["gallery.html","gallery/gallery-banner.png.png","gallery-banner",1983]
];
const manifest=JSON.parse(await readFile(resolve(dir,"development/app-2027/v47-responsive-assets.json"),"utf8"));
const files=new Map(),pages=new Map();
for(const [page,original] of specs){
 const html=(await readFile(resolve(dir,page),"utf8")).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
 pages.set(page,html);files.set(original,await readFile(resolve(dir,original)));
}
files.set("bry-kelly.jpg",await readFile(resolve(dir,"bry-kelly.jpg")));
for(const row of manifest)files.set("assets/optimized/v47/"+row.asset,await readFile(resolve(dir,"assets/optimized/v47",row.asset)));
function mime(name){return name.endsWith(".webp")?"image/webp":/\.jpe?g$/i.test(name)?"image/jpeg":"image/png"}
const server=createServer((req,res)=>{
 const u=new URL(req.url,"http://127.0.0.1"),name=u.pathname.slice(1);
 if(pages.has(name)){
  let body=pages.get(name);
  // Baseline: same candidate layout, but disable the optimised source for the hero.
  if(u.searchParams.has("baseline"))body=body.replace(/<picture\b[\s\S]*?<\/picture>/,p=>p.replace(/<source\b[^>]*>/g,""));
  res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}).end(body);return;
 }
 if(files.has(name)){const body=files.get(name);res.writeHead(200,{"Content-Type":mime(name),"Content-Length":body.length,"Cache-Control":"no-store"}).end(body);return}
 res.writeHead(404,{"Cache-Control":"no-store"}).end();
});
server.listen(0,"127.0.0.1");await once(server,"listening");
const origin="http://127.0.0.1:"+server.address().port;
let browser;
const metrics=[];
async function measure(spec, width, dpr, baseline=false, throttle=false){
 const [page,original,root,large]=spec;
 const context=await browser.newContext({viewport:{width,height:820},deviceScaleFactor:dpr,serviceWorkers:"block",reducedMotion:"reduce"});
 try{
  await context.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const tab=await context.newPage();
  if(throttle){const cdp=await context.newCDPSession(tab);await cdp.send("Network.enable");await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:75,downloadThroughput:625000,uploadThroughput:125000})}
  await tab.goto(origin+"/"+page+(baseline?"?baseline=1":""),{waitUntil:"load",timeout:45000});
  const hero=tab.locator("picture").first().locator("img");
  await hero.evaluate(img=>img.decode());
  const data=await hero.evaluate(img=>{
   const timing=performance.getEntriesByName(img.currentSrc).filter(e=>e.entryType==="resource").at(-1);
   const b=img.getBoundingClientRect();
   return {path:new URL(img.currentSrc).pathname.slice(1),bytes:timing?.encodedBodySize??0,durationMs:Math.round(timing?.duration??0),width:Math.round(b.width),height:Math.round(b.height),naturalWidth:img.naturalWidth};
  });
  const expected=baseline||page==="pack.html"&&width>768?original:"assets/optimized/v47/"+root+"-"+(width*dpr<=768?768:large)+".webp";
  assert.equal(data.path,expected,page+" width="+width+" dpr="+dpr);assert.equal(data.bytes,files.get(expected).length,page+" measured body bytes");assert.ok(data.width>0&&data.width<=width+1&&data.height>0&&data.naturalWidth>0,page+" rendered dimensions");
  if(page==="pack.html"&&!baseline&&width===375){
   const portrait=tab.locator('a[href="bry-kelly.html"] picture img');await portrait.scrollIntoViewIfNeeded();await portrait.evaluate(img=>img.decode());
   assert.match(await portrait.evaluate(img=>img.currentSrc),/bry-kelly-480\.webp$/);
  }
  return {...data,page,viewport:width,dpr,baseline,throttle};
 }finally{await context.close()}
}
try{
 browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
 // Network throttling applies to the isolated fixture, not production Firebase or the whole app.
 for(const spec of specs){
  const before=await measure(spec,375,1,true,true),after=await measure(spec,375,1,false,true);
  assert.ok(after.bytes<before.bytes,spec[0]+" mobile transfer reduction");
  assert.ok(Math.abs(before.width-after.width)<=1&&Math.abs(before.height-after.height)<=2,spec[0]+" layout parity");
  metrics.push({page:spec[0],originalBytes:before.bytes,v47Bytes:after.bytes,originalMs:before.durationMs,v47Ms:after.durationMs,selected:after.path});
  await measure(spec,430,3);await measure(spec,1280,1);
 }
 const total=metrics.reduce((a,x)=>({original:a.original+x.originalBytes,v47:a.v47+x.v47Bytes}),{original:0,v47:0});
 console.log("V47_BENCHMARK "+JSON.stringify({scenario:"375px DPR1; 5Mbps/75ms isolated Chromium hero resource only",pages:metrics,total,percent:Math.round(1000*(1-total.v47/total.original))/10}));
 console.log("PASS: actual Chromium image selection, measured encoded body bytes, aspect/layout parity, 375px mobile, high-DPR 430px and desktop 1280px; no live Firebase or external requests.");
}finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}
