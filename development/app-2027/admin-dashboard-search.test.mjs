import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","admin-dashboard.html"),"utf8");
const logic=html.match(/\/\/ WOLFPACK ADMIN TOOL SEARCH START([\s\S]*?)\/\/ WOLFPACK ADMIN TOOL SEARCH END/)?.[1];
assert.ok(logic);new vm.Script(logic);
assert.match(html,/\.dashboard\s*\{\s*display:none/);
if(process.argv.includes("--static")){console.log("PASS: admin search syntax and existing visibility gate.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+logic+"</script></body>"));
  const dashboard=page.locator("#dashboard"),search=page.locator("#adminToolSearch"),results=page.locator("#adminToolResults");
  assert.equal(await dashboard.isVisible(),false);
  await dashboard.evaluate(el=>el.classList.add("show"));
  assert.ok(await dashboard.isVisible());
  const count=await dashboard.locator(".control-card").count();assert.ok(count>=15);
  assert.equal(await results.textContent(),count+" of "+count+" tools shown");
  const original=await dashboard.locator(".control-card").evaluateAll(els=>els.map(e=>e.getAttribute("href")));
  await search.fill("notification manager");await search.press("Enter");
  const visible=dashboard.locator(".control-card:visible");
  assert.equal(await visible.count(),1);assert.match(await visible.first().textContent(),/NOTIFICATION MANAGER/);
  await search.fill("unmatched-tool-123");await search.press("Enter");
  assert.equal(await visible.count(),0);assert.match(await results.textContent(),/Try another search/);
  await page.locator("#clearAdminToolSearch").click();
  assert.equal(await visible.count(),count);assert.ok(await search.evaluate(e=>e===document.activeElement));
  await search.fill("fighter");await search.press("Enter");await dashboard.locator('.admin-jump-nav a[href="#admin-community"]').click();
  assert.equal(await visible.count(),count);
  assert.deepEqual(await dashboard.locator(".control-card").evaluateAll(els=>els.map(e=>e.getAttribute("href"))),original);
  const bounds=await page.locator("#adminToolSearchForm").boundingBox();
  for(const control of await page.locator("#adminToolSearchForm input,#adminToolSearchForm button").all()){
   const b=await control.boundingBox();assert.ok(b&&b.height>=44&&b.x>=bounds.x-1&&b.x+b.width<=bounds.x+bounds.width+1);
  }
  await dashboard.evaluate(el=>el.classList.remove("show"));assert.equal(await dashboard.isVisible(),false);
  await page.close();
 }
 console.log("PASS: administration tool search, result counts, empty/reset, section jump, unchanged destinations and signed-out visibility at 1280/700/375/320. Synthetic admin view; no Firebase or permission changes.");
}finally{await browser.close()}
