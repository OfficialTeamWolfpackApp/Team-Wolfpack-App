import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","gallery.html"),"utf8");
const logic=html.match(/\/\/ WOLFPACK PHOTO VIEWER START([\s\S]*?)\/\/ WOLFPACK PHOTO VIEWER END/)?.[1];
const swipe=html.match(/\/\/ WOLFPACK VIEWER SWIPE START([\s\S]*?)\/\/ WOLFPACK VIEWER SWIPE END/)?.[1];
assert.ok(logic&&swipe);new vm.Script(logic);
const ctx=vm.createContext({lightboxImage:{addEventListener(){}}});vm.runInContext(swipe,ctx);
for(const [dx,dy,ms,want] of [[-80,0,200,1],[80,0,200,-1],[15,0,200,0],[90,100,200,0],[80,0,1200,0],[48,32,0,-1]])assert.equal(ctx.swipeDirection(dx,dy,ms),want);
if(process.argv.includes("--static")){console.log("PASS: swipe direction and gesture thresholds.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const setup=`const lightbox=document.querySelector("#lightbox"),lightboxImage=document.querySelector("#lightboxImage"),lightboxClose=document.querySelector("#lightboxClose");window.seed=()=>openLightbox("https://fixture.invalid/one.svg","One",["one","two","three"].map(s=>({src:"https://fixture.invalid/"+s+".svg",alt:s,details:s})),1);window.gesture=(dx,dy,mode="normal")=>{const start={identifier:1,clientX:160,clientY:150},end={identifier:1,clientX:160+dx,clientY:150+dy};const emit=(type,touches,changedTouches)=>{const event=new Event(type,{bubbles:true});Object.defineProperties(event,{touches:{value:touches},changedTouches:{value:changedTouches}});lightboxImage.dispatchEvent(event)};emit("touchstart",mode==="multi"?[start,{identifier:2,clientX:170,clientY:150}]:[start],[start]);if(mode==="cancel")emit("touchcancel",[],[start]);if(mode==="pinch")emit("touchmove",[start,{identifier:2,clientX:170,clientY:150}],[]);emit("touchend",[],[end])};`;
try{
 for(const width of [430,375,320]){
  const page=await browser.newPage({viewport:{width,height:820},hasTouch:true,isMobile:true});
  await page.route("**/*",r=>r.request().url().startsWith("https://fixture.invalid/")?r.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="200"><rect width="100" height="200" fill="blue"/></svg>'}):r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+setup+logic+"\nseed();</script></body>"));
  const count=page.locator("#lightboxCount");assert.equal(await count.textContent(),"2 of 3");
  await page.evaluate(()=>gesture(-90,5));assert.equal(await count.textContent(),"3 of 3");
  await page.evaluate(()=>gesture(-90,5));assert.equal(await count.textContent(),"3 of 3");
  await page.evaluate(()=>gesture(90,5));assert.equal(await count.textContent(),"2 of 3");
  for(const args of [[10,0],[90,100],[90,0,"multi"],[90,0,"pinch"],[90,0,"cancel"]]){await page.evaluate(args=>gesture(...args),args);assert.equal(await count.textContent(),"2 of 3")}
  await page.locator("#lightboxPrev").click();assert.equal(await count.textContent(),"1 of 3");
  await page.evaluate(()=>gesture(90,0));assert.equal(await count.textContent(),"1 of 3");
  await page.locator("#lightboxClose").click();assert.equal(await page.locator("#lightbox").isVisible(),false);
  await page.close();
 }
 console.log("PASS: mobile horizontal swipes, first/last boundaries, short/vertical/pinch/cancel rejection and existing controls at 430/375/320. Synthetic touch events; no Firebase.");
}finally{await browser.close()}
