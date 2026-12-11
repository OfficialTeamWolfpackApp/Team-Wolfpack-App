import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","admin-dashboard.html"),"utf8")).replace(/\r\n?/g,"\n");
const section=html.match(/<!-- WOLFPACK MERCH ADMIN START -->([\s\S]*?)<!-- WOLFPACK MERCH ADMIN END -->/)?.[1];assert.ok(section);assert.match(section,/no live shop, stock system, order database or payment processing/);
assert.deepEqual(Array.from(section.matchAll(/href="([^"]+)"/g),m=>m[1]),["merch.html","admin-contact.html"]);
const logic=html.match(/\/\/ WOLFPACK ADMIN TOOL SEARCH START([\s\S]*?)\/\/ WOLFPACK ADMIN TOOL SEARCH END/)?.[1];assert.ok(logic);new vm.Script(logic);assert.match(html,/\.dashboard\s*\{\s*display:none/);
if(process.argv.includes("--static")){console.log("PASS: manual merchandise administration destinations and existing visibility gate.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+logic+"</script></body>"));
  const dashboard=page.locator("#dashboard"),area=page.locator("#admin-merchandise");assert.equal(await area.isVisible(),false);
  await dashboard.evaluate(e=>e.classList.add("show"));assert.ok(await area.isVisible());
  assert.deepEqual(await area.locator(".control-card").evaluateAll(els=>els.map(e=>e.getAttribute("href"))),["merch.html","admin-contact.html"]);
  await page.locator("#adminToolSearch").fill("merchandise");await page.locator("#adminToolSearch").press("Enter");assert.equal(await area.locator(".control-card:visible").count(),2);
  await dashboard.locator('.admin-jump-nav a[href="#admin-merchandise"]').click();assert.equal(await page.locator("#adminToolSearch").inputValue(),"");
  for(const el of await area.locator(".control-card").all()){const b=await el.boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1)}
  await dashboard.evaluate(e=>e.classList.remove("show"));assert.equal(await area.isVisible(),false);await page.close();
 }
 console.log("PASS: merchandise admin shortcuts, manual workflow notice, existing contact manager, search, section jump, signed-out gate and mobile layout at 1280/700/375/320. Synthetic admin view; no Firebase.");
}finally{await browser.close()}
