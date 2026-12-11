import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","sponsors.html"),"utf8")).replace(/\r\n?/g,"\n");
const logic=html.match(/\/\/ WOLFPACK PACKAGE FINDER START([\s\S]*?)\/\/ WOLFPACK PACKAGE FINDER END/)?.[1];
assert.ok(logic);new vm.Script(logic);
const ids=Array.from(html.matchAll(/class="package-enquire" href="sponsorship-apply\.html\?package=([^"]+)"/g),m=>m[1]);assert.equal(ids.length,16);assert.equal(new Set(ids).size,16);
if(process.argv.includes("--static")){console.log("PASS: package finder syntax and sixteen unique existing enquiry destinations.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+logic+"</script></body>"));
  const cards=page.locator("#sponsorshipPackages .package-card");assert.equal(await cards.count(),16);
  const result=page.locator("#packageResults");assert.match(await result.textContent(),/16 of 16/);
  for(const category of ["0","1","2","3"]){await page.locator("#packageCategory").selectOption(category);assert.equal(await page.locator("#sponsorshipPackages .package-card:visible").count(),4);assert.match(await result.textContent(),/4 of 16/)}
  await page.locator("#packageClear").click();await page.locator("#packageSearch").fill("bronze sponsor");assert.equal(await page.locator("#sponsorshipPackages .package-card:visible").count(),1);
  assert.equal(await page.locator("#sponsorshipPackages .package-card:visible a").getAttribute("href"),"sponsorship-apply.html?package=2027-bronze");
  await page.locator("#packageSearch").fill("no match fixture");assert.match(await result.textContent(),/0 of 16/);
  await page.locator("#packageClear").click();assert.equal(await page.locator("#packageSearch").evaluate(e=>e===document.activeElement),true);
  assert.equal(await page.locator("#sponsorshipPackages .package-card:visible").count(),16);
  for(const id of ["packageCategory","packageSearch","packageClear"]){const b=await page.locator("#"+id).boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1)}
  await page.close();
 }
 console.log("PASS: all sixteen existing packages, category/search filters, reset, empty state, original enquiry destinations and mobile controls at 1280/700/375/320. No Firebase or submissions.");
}finally{await browser.close()}
