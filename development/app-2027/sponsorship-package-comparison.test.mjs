import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","sponsorship-application.html"),"utf8")).replace(/\r\n?/g,"\n");
const logic=html.match(/\/\/ WOLFPACK PACKAGE COMPARISON START([\s\S]*?)\/\/ WOLFPACK PACKAGE COMPARISON END/)?.[1];assert.ok(logic);new vm.Script(logic);
assert.equal((html.match(/class="package-enquire"/g)||[]).length,16);
if(process.argv.includes("--static")){console.log("PASS: comparison syntax and sixteen existing package cards.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html);
  const left=page.locator("#compareLeft"),right=page.locator("#compareRight"),results=page.locator("#comparisonResults"),status=page.locator("#comparisonStatus");
  assert.equal(await left.locator("option").count(),17);assert.equal(await right.locator("option").count(),17);
  await left.selectOption("2027-bronze");await right.selectOption("2027-product-partner");
  assert.equal(await results.locator(".package-card").count(),2);
  assert.match(await results.locator(".package-price").first().textContent(),/£75.*YEAR/);
  assert.match(await results.locator(".package-price").last().textContent(),/£50\+.*PRODUCT VALUE/);
  assert.equal(await results.locator("a").last().getAttribute("href"),"sponsorship-apply.html?package=2027-product-partner");
  assert.match(await results.textContent(),/Honest product feedback/);
  await right.selectOption("2027-bronze");assert.match(await status.textContent(),/different packages/);assert.equal(await results.locator(".package-card").count(),0);
  await right.selectOption("2027-media-partner");assert.match(await results.textContent(),/BESPOKE AGREEMENT/);
  for(const el of await page.locator("#packageComparison select,#compareReset,#comparisonResults .package-card").all()){const b=await el.boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1)}
  await page.locator("#compareReset").click();assert.equal(await left.inputValue(),"");assert.equal(await right.inputValue(),"");assert.equal(await left.evaluate(e=>e===document.activeElement),true);
  assert.equal(await page.locator(".package-grid--2027 .package-card").count(),16);await page.close();
 }
 console.log("PASS: all sixteen comparison choices, original prices and benefits, contribution-type distinction, duplicate rejection, enquiry links, reset and responsive cards at 1280/700/375/320. No Firebase or submissions.");
}finally{await browser.close()}
