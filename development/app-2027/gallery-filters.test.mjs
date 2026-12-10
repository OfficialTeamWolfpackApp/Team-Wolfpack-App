import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","gallery.html"),"utf8");
const logic=html.match(/\/\/ WOLFPACK LIVE GALLERY FILTER START([\s\S]*?)\/\/ WOLFPACK LIVE GALLERY FILTER END/)?.[1];
assert.ok(logic);new vm.Script(logic);
const data=[{id:"a",published:true,category:"team-wolfie",event:"Dudley Hall",caption:"Mrs Wolfie",date:"2027-02-27",imageURL:"https://fixture.invalid/a.jpg"},{id:"b",published:true,category:"fight-night",event:"Fight Night",caption:"Featured poster",featured:true,date:"2026-01-01",imageURL:"https://fixture.invalid/b.jpg"},{id:"c",published:true,category:"greig-sloan",caption:"<Archive>",date:"2026-09-19",imageURL:"https://fixture.invalid/c.jpg"},{id:"draft",published:false,category:"team-wolfie",caption:"Unpublished media"}];
const ctx=vm.createContext({liveGalleryFilters:null,document:{getElementById:()=>({addEventListener(){}})}});vm.runInContext(logic,ctx);
assert.deepEqual(Array.from(ctx.selectLiveGallery(data,"all",""),u=>u.id),["b","a","c"]);
assert.equal(ctx.selectLiveGallery(data,"team-wolfie","dudley wolfie").length,1);
assert.equal(ctx.selectLiveGallery(data,"all","unpublished").length,0);
if(process.argv.includes("--static")){console.log("PASS: gallery selection, published-only gate and featured/date order.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const setup='const liveGalleryGrid=document.querySelector("#liveGalleryGrid"),liveGalleryFilters=document.querySelector("#liveGalleryFilters"),liveLightbox=document.querySelector("#lightbox"),liveLightboxImage=document.querySelector("#lightboxImage"),liveLightboxDetails=document.querySelector("#lightboxDetails");let liveGalleryItems=[],activeGalleryFilter="all",liveGallerySearch="",galleryReady=false,galleryFailed=false;';
  const seed='window.seedGallery=()=>{liveGalleryItems='+JSON.stringify(data)+';galleryReady=true;renderLiveGallery()};';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+setup+logic+seed+"</script></body>"));
  await page.locator('[data-filter="team-wolfie"]').click();assert.match(await page.locator("#liveGalleryGrid").textContent(),/Loading/);
  await page.evaluate(()=>window.seedGallery());const cards=page.locator(".live-gallery-card");assert.equal(await cards.count(),1);
  await page.locator('[data-filter="all"]').click();assert.equal(await cards.count(),3);assert.match(await cards.first().textContent(),/FEATURED/);assert.equal(await cards.last().locator(".live-gallery-caption").textContent(),"<Archive>");
  await page.locator("#liveGallerySearch").fill("dudley wolfie");await page.locator("#liveGallerySearch").press("Enter");assert.equal(await cards.count(),1);
  assert.equal(await page.locator("#liveGalleryResults").textContent(),"1 of 3 photos shown");
  await page.locator('[data-filter="training"]').click();assert.match(await page.locator("#liveGalleryGrid").textContent(),/No published photos match/);
  await page.locator("#clearGallerySearch").click();await page.locator('[data-filter="all"]').click();assert.equal(await cards.count(),3);
  assert.equal(await page.locator('[data-filter="all"]').getAttribute("aria-pressed"),"true");
  for(const el of await page.locator(".live-filter,.gallery-search button,.gallery-search input").all()){const box=await el.boundingBox();assert.ok(box&&box.height>=44)}
  await page.close();
 }
 console.log("PASS: live gallery search/categories, featured-first ordering, unpublished exclusion, escaped captions, loading/empty states, result counts and touch controls at 1280/700/375/320. Synthetic media; no Firebase.");
}finally{await browser.close()}
