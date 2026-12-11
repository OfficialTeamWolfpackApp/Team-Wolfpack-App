import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","merch.html"),"utf8")).replace(/\r\n?/g,"\n");
const logic=html.match(/\/\/ WOLFPACK MERCH ENQUIRY START([\s\S]*?)\/\/ WOLFPACK MERCH ENQUIRY END/)?.[1];assert.ok(logic);new vm.Script(logic);
assert.doesNotMatch(logic,/localStorage|sessionStorage|fetch\s*\(/);
if(process.argv.includes("--static")){console.log("PASS: local merchandise planner syntax and no storage or network operations.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,430,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const mock='Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async text=>{if(window.failCopy)throw Error("fixture");window.copied=text}}});';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+mock+logic+"</script></body>"));
  const copy=page.locator("#merchCopyDraft"),summary=page.locator("#merchDraftSummary");
  assert.ok(await copy.isDisabled());await page.locator("#merchItem").selectOption("Team Wolfpack T-Shirt");assert.ok(await copy.isEnabled());
  await page.locator("#merchSize").fill("Usual L");await page.locator("#merchQuantity").fill("2");await page.locator("#merchEditionPreference").selectOption("Cobalt Storm × Molten Steel");await page.locator("#merchNotes").fill("<Example>");assert.match(await summary.textContent(),/Preferred size: Usual L/);assert.match(await summary.textContent(),/<Example>/);
  for(const invalid of ["0","100","1.5",""]){await page.locator("#merchQuantity").fill(invalid);assert.ok(await copy.isDisabled())}
  await page.locator("#merchQuantity").fill("2");await copy.click();await page.waitForFunction(()=>window.copied?.includes("Preferred quantity: 2"));assert.match(await page.locator("#merchDraftStatus").textContent(),/Nothing has been sent/);
  await page.evaluate(()=>window.failCopy=true);await copy.click();await page.waitForFunction(()=>document.querySelector("#merchDraftStatus").textContent.includes("Unable to copy"));
  assert.equal(await page.locator(".merch-planner-actions a").getAttribute("href"),"contact.html");
  await page.locator("#merchResetDraft").click();assert.ok(await copy.isDisabled());assert.equal(await page.locator("#merchNotes").inputValue(),"");
  for(const el of await page.locator(".merch-planner-controls input,.merch-planner-controls select,.merch-planner-controls textarea,.merch-planner-actions button,.merch-planner-actions a").all()){const b=await el.boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1)}
  await page.close();
 }
 console.log("PASS: local sizing and quantity preferences, edition selection, literal notes, clipboard success/failure, reset and mobile controls at 1280/700/430/375/320. No orders or Firebase.");
}finally{await browser.close()}
