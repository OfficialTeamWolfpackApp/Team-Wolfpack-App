import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
const home=await readFile(resolve(process.argv[2]||".","home.html"),"utf8");
const expected=["fights.html","updates.html","pack.html","sponsors.html","supporter-account.html","gallery.html","merch.html","mrs-wolfie.html","https://officialteamwolfpackapp.github.io/Mrs-Wolfie/index.html"];
const section=home.match(/<section id="homeQuickAccess"[\s\S]*?<\/section>/)?.[0];
assert.ok(section);
assert.deepEqual([...section.matchAll(/<a href="([^"]+)"/g)].map(m=>m[1]),expected);
assert.match(section,/target="_blank" rel="noopener noreferrer"/);
if(process.argv.includes("--static")){console.log("PASS: nine shortcut destinations and external link safety (static).");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.abort());
  await page.setContent(home.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,""));
  const area=page.locator("#homeQuickAccess"),links=area.locator("a");
  assert.equal(await area.getAttribute("aria-labelledby"),"homeQuickAccessTitle");
  assert.equal(await links.count(),9);
  await area.scrollIntoViewIfNeeded();
  const bounds=await area.boundingBox();assert.ok(bounds);
  for(let i=0;i<9;i++){
   const link=links.nth(i),box=await link.boundingBox();
   assert.equal(await link.getAttribute("href"),expected[i]);
   assert.ok(box&&box.height>=44&&box.width>=44,"Touch target "+i+" at "+width);
   assert.ok(box.x>=bounds.x-1&&box.x+box.width<=bounds.x+bounds.width+1,"Card overflow "+i+" at "+width);
   assert.ok(await link.evaluate(e=>e.scrollWidth<=e.clientWidth+1),"Content overflow");
   if(i===0)await link.focus();else await page.keyboard.press("Tab");
   assert.ok(await link.evaluate(e=>e===document.activeElement),"Keyboard order "+i);
  }
  await page.close();
 }
 console.log("PASS: nine homepage shortcuts, correct destinations, accessible heading, keyboard order, touch targets and no card overflow at 1280/700/375/320. Scripts disabled; no external requests.");
}finally{await browser.close()}
