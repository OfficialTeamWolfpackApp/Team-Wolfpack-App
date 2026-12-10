import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","gallery.html"),"utf8");
const logic=html.match(/\/\/ WOLFPACK PHOTO VIEWER START([\s\S]*?)\/\/ WOLFPACK PHOTO VIEWER END/)?.[1];
const live=html.match(/\/\/ WOLFPACK LIVE GALLERY FILTER START([\s\S]*?)\/\/ WOLFPACK LIVE GALLERY FILTER END/)?.[1];
assert.ok(logic&&live);new vm.Script(logic);new vm.Script(live);
if(process.argv.includes("--static")){console.log("PASS: shared viewer syntax.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const data=["one","two","three"].map((id,i)=>({id,published:true,category:"team-wolfie",caption:"Photo "+id,event:"Synthetic event",date:"2027-01-0"+(3-i),imageURL:"https://fixture.invalid/"+id+".svg"}));
try{
 for(const width of [1280,700,430,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.request().url().startsWith("https://fixture.invalid/")?r.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="200"><rect width="100" height="200" fill="blue"/></svg>'}):r.abort());
  const setup='const lightbox=document.querySelector("#lightbox"),lightboxImage=document.querySelector("#lightboxImage"),lightboxClose=document.querySelector("#lightboxClose");const liveGalleryGrid=document.querySelector("#liveGalleryGrid"),liveGalleryFilters=document.querySelector("#liveGalleryFilters");let liveGalleryItems='+JSON.stringify(data)+',activeGalleryFilter="all",liveGallerySearch="",galleryReady=true,galleryFailed=false;';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+setup+logic+live+"\nrenderLiveGallery();</script></body>"));
  const viewer=page.locator("#lightbox"),close=page.locator("#lightboxClose"),prev=page.locator("#lightboxPrev"),next=page.locator("#lightboxNext"),count=page.locator("#lightboxCount");
  const trigger=page.locator(".live-gallery-image").first();assert.equal(await viewer.isVisible(),false);assert.ok(await viewer.evaluate(e=>e.inert));
  await trigger.focus();await page.keyboard.press("Enter");assert.ok(await viewer.isVisible());assert.ok(await close.evaluate(e=>e===document.activeElement));
  assert.equal(await count.textContent(),"1 of 3");assert.ok(await prev.isDisabled());assert.ok(await page.locator(".page").evaluate(e=>e.inert));
  await page.keyboard.press("ArrowRight");assert.equal(await count.textContent(),"2 of 3");
  assert.match(await page.locator("#lightboxDetails").textContent(),/Photo two/);
  await next.click();assert.equal(await count.textContent(),"3 of 3");assert.ok(await next.isDisabled());
  await page.keyboard.press("ArrowRight");assert.equal(await count.textContent(),"3 of 3");
  await page.keyboard.press("ArrowLeft");assert.equal(await count.textContent(),"2 of 3");
  await close.focus();await page.keyboard.press("Shift+Tab");assert.ok(await next.evaluate(e=>e===document.activeElement));await page.keyboard.press("Tab");assert.ok(await close.evaluate(e=>e===document.activeElement));
  const box=await page.locator("#lightboxImage").boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=820);
  await page.keyboard.press("Escape");assert.equal(await viewer.isVisible(),false);assert.equal(await page.locator(".page").evaluate(e=>e.inert),false);assert.ok(await trigger.evaluate(e=>e===document.activeElement));assert.equal(await page.locator("#lightboxImage").getAttribute("src"),null);
  await page.evaluate(()=>openLightbox("https://fixture.invalid/one.svg","Archive photo"));assert.equal(await count.textContent(),"1 of 1");assert.ok(await prev.isDisabled());assert.ok(await next.isDisabled());await close.click();
  await page.close();
 }
 console.log("PASS: fullscreen viewer live/archive opening, photo count, previous/next boundaries, arrow keys, focus trap, Escape, background isolation, focus restoration and image fit at 1280/700/430/375/320. Synthetic media; no Firebase.");
}finally{await browser.close()}
