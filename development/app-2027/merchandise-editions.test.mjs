import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
const html=(await readFile(resolve(process.argv[2]||".","merch.html"),"utf8")).replace(/\r\n?/g,"\n");
const section=html.match(/<!-- WOLFPACK MERCH EDITIONS START -->([\s\S]*?)<!-- WOLFPACK MERCH EDITIONS END -->/)?.[1];assert.ok(section);
assert.equal((section.match(/class="edition-card"/g)||[]).length,4);assert.equal((section.match(/href="contact.html"/g)||[]).length,4);assert.match(section,/not product photographs or an offer of stock/);
if(process.argv.includes("--static")){console.log("PASS: four illustrative colour editions and manual contact links.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,430,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,""));
  const cards=page.locator(".edition-card");assert.equal(await cards.count(),4);
  for(const name of ["COBALT STORM × MOLTEN STEEL","COBALT STORM × NEON PINK","GLACIER BLUE × DEEP CRIMSON","PEARL WOLFIE • LIMITED EDITION CONCEPT"])assert.equal(await cards.getByRole("heading",{name,exact:true}).count(),1);
  for(const card of await cards.all()){assert.equal(await card.locator(".edition-colours span").count(),3);assert.equal(await card.locator("a").getAttribute("href"),"contact.html");assert.match(await card.textContent(),/DESIGN PREVIEW/);const b=await card.boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=width+1);assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+2));assert.ok((await card.locator("a").boundingBox()).height>=44)}
  assert.equal(await page.locator(".merch-grid .merch-card").count(),4);await page.close();
 }
 console.log("PASS: four established colour editions, labelled illustrative swatches, manual enquiries, original catalogue preserved and responsive showcase at 1280/700/430/375/320. No orders or Firebase.");
}finally{await browser.close()}
