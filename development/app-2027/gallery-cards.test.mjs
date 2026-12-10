import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","gallery.html"),"utf8");
const logic=html.match(/\/\/ WOLFPACK GALLERY CARD START([\s\S]*?)\/\/ WOLFPACK GALLERY CARD END/)?.[1];
assert.ok(logic);new vm.Script(logic);
if(process.argv.includes("--static")){console.log("PASS: gallery media card syntax.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const setup=`const galleryOutput=document.querySelector("#galleryOutput");window.opens=[];
function isImageFile(n){return /\\.jpg$/i.test(n)}function isVideoFile(n){return /\\.mp4$/i.test(n)}function naturalSort(a,b){return a.name.localeCompare(b.name,undefined,{numeric:true})}function getVideoThumbnail(){return ""}function openGallery(card){opens.push(card.dataset.title)}function openLightbox(src,alt){opens.push(alt)}
window.photos=()=>{document.querySelector("#openedGallery").classList.add("show");renderPhotos([{name:"photo10.jpg",type:"file",download_url:"https://fixture.invalid/photo.svg"},{name:"photo2.jpg",type:"file",download_url:"https://fixture.invalid/photo.svg"}])};
window.videos=()=>renderVideos([{name:"video1.mp4",type:"file",download_url:"https://fixture.invalid/video.mp4"}],"fixture");`;
try{
 for(const width of [1280,700,430,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.request().url()==="https://fixture.invalid/photo.svg"?r.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="blue"/></svg>'}):r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+setup+logic+"</script></body>"));
  const album=page.locator(".photo-card").first();assert.equal(await album.getAttribute("role"),"button");assert.ok(await album.locator(".album-card-title").isVisible());
  await album.focus();await page.keyboard.press("Enter");assert.equal(await page.evaluate(()=>opens.length),1);
  await page.evaluate(()=>window.photos());
  const items=page.locator("#galleryOutput .media-item");assert.equal(await items.count(),2);
  assert.equal(await items.first().locator(".gallery-file-caption").textContent(),"photo2.jpg");
  const image=items.first().locator("img");await image.scrollIntoViewIfNeeded();await image.focus();await page.keyboard.press("Space");assert.equal(await page.evaluate(()=>opens.at(-1)),"photo2.jpg");
  assert.equal(await image.getAttribute("aria-label"),"Open photo: photo2.jpg");
  for(const item of await items.all()){const b=await item.boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1)}
  await image.evaluate(e=>e.dispatchEvent(new Event("error")));assert.match(await items.first().textContent(),/Photo temporarily unavailable/);
  await page.evaluate(()=>window.videos());assert.equal(await page.locator(".gallery-file-caption").textContent(),"video1.mp4");
  await page.close();
 }
 console.log("PASS: album titles, keyboard photo/album activation, natural ordering, archive captions, image fallback, video caption and responsive media cards at 1280/700/430/375/320. Synthetic media; no Firebase.");
}finally{await browser.close()}
