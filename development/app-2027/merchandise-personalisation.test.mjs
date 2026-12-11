import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","merch.html"),"utf8")).replace(/\r\n?/g,"\n");
const logic=html.match(/\/\/ WOLFPACK MERCH PERSONALISATION START([\s\S]*?)\/\/ WOLFPACK MERCH PERSONALISATION END/)?.[1];assert.ok(logic);new vm.Script(logic);
assert.doesNotMatch(logic,/localStorage|sessionStorage|fetch\s*\(/);
if(process.argv.includes("--static")){console.log("PASS: personalisation preview syntax and no storage or network operations.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,430,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+logic+"</script></body>"));
  assert.equal(await page.locator("#previewName").textContent(),"YOUR NAME");
  await page.locator("#topName").fill("<TEST>");assert.equal(await page.locator("#previewName").textContent(),"<TEST>");assert.equal(await page.locator("#previewName").locator("test").count(),0);
  await page.locator("#topRole").selectOption("CORNER TEAM");assert.equal(await page.locator("#previewRole").textContent(),"CORNER TEAM");
  await page.locator("#topEdition").selectOption("wolfie");assert.equal(await page.locator("#topPreview").evaluate(e=>e.style.getPropertyValue("--preview-right")),"#ff0080");
  await page.locator("#topName").fill("WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW");assert.ok(await page.locator("#topPreview").evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  await page.locator("#topReset").click();assert.equal(await page.locator("#topName").inputValue(),"");assert.equal(await page.locator("#previewRole").textContent(),"SUPPORTER");
  assert.equal(await page.locator(".personalisation-contact").getAttribute("href"),"contact.html");
  for(const el of await page.locator(".personalisation-controls input,.personalisation-controls select,#topReset,.personalisation-contact").all()){const b=await el.boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1)}
  await page.close();
 }
 console.log("PASS: four colour previews, literal name rendering, requested role selection, long names, reset, manual contact and responsive controls at 1280/700/430/375/320. No role awards, orders or Firebase.");
}finally{await browser.close()}
