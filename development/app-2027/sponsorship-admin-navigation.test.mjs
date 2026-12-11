import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","admin-dashboard.html"),"utf8")).replace(/\r\n?/g,"\n");
const logic=html.match(/\/\/ WOLFPACK ADMIN TOOL SEARCH START([\s\S]*?)\/\/ WOLFPACK ADMIN TOOL SEARCH END/)?.[1];assert.ok(logic);new vm.Script(logic);
assert.match(html,/\.dashboard\s*\{\s*display:none/);
const section=html.slice(html.indexOf('<section id="admin-sponsors"'),html.indexOf('<section id="admin-enquiries"'));
const routes=["admin-sponsors.html","admin-sponsors.html#supporters","admin-sponsorship-enquiries.html","admin-partnership-ledger.html","admin-partnership-recognition.html"];
for(const route of routes)assert.ok(section.includes('href="'+route+'"'));
assert.match(section,/Online applications, automated payments, renewals and badge awards are not enabled/);
if(process.argv.includes("--static")){console.log("PASS: admin partnership navigation destinations and existing access gate.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+logic+"</script></body>"));
  const dashboard=page.locator("#dashboard"),area=page.locator("#admin-sponsors");assert.equal(await area.isVisible(),false);
  await dashboard.evaluate(el=>el.classList.add("show"));assert.ok(await area.isVisible());
  const choices=await area.locator(".control-card").evaluateAll(els=>els.map(e=>e.getAttribute("href")));assert.deepEqual(choices.sort(),routes.slice().sort());
  assert.equal(await area.locator(".admin-partnership-notice nav a").count(),3);
  assert.match(await area.textContent(),/Private local ledger only/);
  await page.locator("#adminToolSearch").fill("partnership recognition");await page.locator("#adminToolSearch").press("Enter");assert.equal(await area.locator(".control-card:visible").count(),1);
  await dashboard.locator('.admin-jump-nav a[href="#admin-sponsors"]').click();assert.equal(await area.locator(".control-card:visible").count(),5);
  for(const el of await area.locator(".admin-partnership-notice a,.control-card").all()){const b=await el.boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1)}
  await dashboard.evaluate(el=>el.classList.remove("show"));assert.equal(await area.isVisible(),false);await page.close();
 }
 console.log("PASS: partnership admin grouping, existing tool destinations, closed automation notice, public previews, admin search, signed-out gate and mobile layout at 1280/700/375/320. Synthetic admin view; no Firebase.");
}finally{await browser.close()}
