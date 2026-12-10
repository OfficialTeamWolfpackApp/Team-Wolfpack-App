import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","admin-dashboard.html"),"utf8");
const menu=html.match(/\/\/ WOLFPACK ADMIN DRAWER START([\s\S]*?)\/\/ WOLFPACK ADMIN DRAWER END/)?.[1];
assert.ok(menu);new vm.Script(menu);
if(process.argv.includes("--static")){console.log("PASS: admin drawer syntax.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,950,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+menu+"</script></body>"));
  const dashboard=page.locator("#dashboard"),drawer=page.locator("#twAdminMenu"),open=page.locator("#twAdminMenuOpen"),close=page.locator("#twAdminMenuClose");
  assert.equal(await dashboard.isVisible(),false);
  assert.equal(await drawer.evaluate(e=>e.inert),true);
  await open.click();assert.equal(await open.getAttribute("aria-expanded"),"true");assert.ok(await close.evaluate(e=>document.activeElement===e));
  assert.ok(await page.locator("main").evaluate(e=>e.inert));
  await page.keyboard.press("Shift+Tab");assert.ok(await drawer.evaluate(e=>e.contains(document.activeElement)&&document.activeElement.id!=="twAdminMenuClose"));
  await page.keyboard.press("Tab");assert.ok(await close.evaluate(e=>document.activeElement===e));
  await page.keyboard.press("Escape");assert.ok(await open.evaluate(e=>document.activeElement===e));assert.equal(await drawer.evaluate(e=>e.inert),true);
  await open.click();await close.click();assert.equal(await open.getAttribute("aria-expanded"),"false");
  await dashboard.evaluate(e=>e.classList.add("show"));
  for(const section of await dashboard.locator(".control-section").all()){
   const bound=await section.boundingBox();if(!bound)continue;
   for(const card of await section.locator(".control-card").all()){
    const b=await card.boundingBox();assert.ok(b&&b.height>=44&&b.x>=bound.x-1&&b.x+b.width<=bound.x+bound.width+1,"Card bounds at "+width);
    assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+2),"Card content overflow");
   }
  }
  assert.ok(await dashboard.locator('.control-section').first().evaluate(e=>parseFloat(getComputedStyle(e).scrollMarginTop)>=64));
  await dashboard.evaluate(e=>e.classList.remove("show"));assert.equal(await dashboard.isVisible(),false);
  await page.close();
 }
 console.log("PASS: admin dashboard drawer focus, wrap, Escape, inert background, signed-out gate, card bounds and anchored sections at 1280/950/700/375/320. Synthetic view; no Firebase or permission changes.");
}finally{await browser.close()}
