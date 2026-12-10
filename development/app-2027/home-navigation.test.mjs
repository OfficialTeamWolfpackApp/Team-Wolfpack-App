import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url),{chromium}=require("playwright");
const home=await readFile(resolve(process.argv[2]||".","home.html"),"utf8");
const scripts=[...home.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
const menu=scripts.find(m=>m[1].includes("let menuIsOpen = false"));
assert.ok(menu,"Menu script not found");
const fixture=home.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+menu[1]+"</script></body>");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.abort());
  await page.setContent(fixture);
  const trigger=page.locator("#menuButton"),drawer=page.locator("#sideMenu"),close=page.locator("#closeMenuButton");
  assert.equal(await trigger.getAttribute("aria-expanded"),"false");assert.equal(await drawer.getAttribute("aria-hidden"),"true");
  assert.equal(await drawer.evaluate(e=>e.inert),true);
  await trigger.click();assert.equal(await trigger.getAttribute("aria-expanded"),"true");
  assert.equal(await drawer.evaluate(e=>e.inert),false);assert.equal(await drawer.getAttribute("aria-hidden"),null);
  assert.equal(await close.evaluate(e=>document.activeElement===e),true);
  assert.equal(await page.locator("body > main").evaluate(e=>e.inert),true);
  assert.equal(await drawer.locator('a[href="home.html"]').getAttribute("aria-current"),"page");
  await page.keyboard.press("Shift+Tab");assert.equal(await drawer.evaluate(e=>e.contains(document.activeElement)&&document.activeElement.id!=="closeMenuButton"),true);
  await page.keyboard.press("Tab");assert.equal(await close.evaluate(e=>document.activeElement===e),true);
  await page.keyboard.press("Escape");assert.equal(await trigger.evaluate(e=>document.activeElement===e),true);
  assert.equal(await drawer.getAttribute("aria-hidden"),"true");assert.equal(await page.locator("body > main").evaluate(e=>e.inert),false);
  await trigger.click();await close.click();assert.equal(await trigger.getAttribute("aria-expanded"),"false");
  assert.equal(await trigger.evaluate(e=>document.activeElement===e),true);
  await page.close();
 }
 console.log("PASS: homepage menu focus, Tab wrap, Escape, close button, inert background, current-page label and closed drawer at 1280/375/320. Other scripts disabled; no external requests.");
}finally{await browser.close()}
