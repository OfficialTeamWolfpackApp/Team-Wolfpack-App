import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","merch.html"),"utf8")).replace(/\r\n?/g,"\n");
const logic=html.match(/\/\/ WOLFPACK MERCH FINDER START([\s\S]*?)\/\/ WOLFPACK MERCH FINDER END/)?.[1];assert.ok(logic);new vm.Script(logic);
assert.equal((html.match(/class="merch-card"/g)||[]).length,4);
if(process.argv.includes("--static")){console.log("PASS: merchandise finder syntax and four original listings.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+logic+"</script></body>"));
  const cards=page.locator(".merch-grid .merch-card"),shown=page.locator(".merch-grid .merch-card:visible"),result=page.locator("#merchResults");
  assert.equal(await cards.count(),4);assert.match(await result.textContent(),/4 of 4/);
  for(const value of ["clothing","fight wear","boxing wear","supporter gear"]){await page.locator("#merchCategory").selectOption(value);assert.equal(await shown.count(),1);assert.match(await shown.textContent(),/COMING SOON/);assert.equal(await shown.getAttribute("href"),"contact.html")}
  await page.locator("#merchClear").click();await page.locator("#merchSearch").fill("boxing shorts");assert.equal(await shown.count(),1);
  await page.locator("#merchSearch").fill("missing item fixture");assert.match(await result.textContent(),/0 of 4/);
  await page.locator("#merchClear").click();assert.equal(await shown.count(),4);assert.ok(await page.locator("#merchSearch").evaluate(e=>e===document.activeElement));
  for(const el of await page.locator("#merchCategory,#merchSearch,#merchClear,.merch-grid .merch-card").all()){const b=await el.boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1)}
  await page.close();
 }
 console.log("PASS: four original merchandise listings, category/search filters, coming-soon status, contact destinations, reset, empty state and mobile layout at 1280/700/375/320. No orders or Firebase.");
}finally{await browser.close()}
