import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const root=resolve(process.argv[2]||".");
const names=["home.html","pack.html","mrs-wolfie.html","sponsors.html","fights.html","merch.html","gallery.html"];
const pages=Object.fromEntries(await Promise.all(names.map(async n=>[n,await readFile(resolve(root,n),"utf8")])));
const scripts={};
for(const [name,html] of Object.entries(pages)){
 const css=html.match(/\/\* V47 MOBILE OPTIMISATION START \*\/([\s\S]*?)\/\* V47 MOBILE OPTIMISATION END \*\//)?.[1];assert.ok(css,name);assert.match(css,/width:44px;height:44px/);assert.match(css,/font-size:16px/);assert.match(css,/prefers-reduced-motion:reduce/);
 const script=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes("let menuIsOpen = false"));assert.ok(script,name);new vm.Script(script);scripts[name]=script;
 assert.match(html,/id="sideMenu"[\s\S]*?aria-hidden="true"[\s\S]*?inert/);assert.match(html,/id="menuButton"[\s\S]*?aria-controls="sideMenu"/);
}
console.log("PASS: mobile touch/readability CSS, accessible drawer markup and controller syntax on seven pages.");
if(process.argv.includes("--static"))process.exit(0);
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const controls={"home.html":"#notificationButton","sponsors.html":"#packageCategory,#packageSearch,#packageClear,#showcaseSearch,#showcaseClear","fights.html":"[data-ticket-filter]","merch.html":"#merchCategory,#merchSearch,#merchClear,#topName,#topEdition,#topRole","gallery.html":"#liveGallerySearch,#clearGallerySearch,.live-filter"};
try{
 for(const width of [320,375,430,700]){
  for(const name of names){
   const page=await browser.newPage({viewport:{width,height:820},reducedMotion:"reduce"});
   await page.route("**/*",r=>r.abort());
   const fixture=pages[name].replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+scripts[name]+"</script></body>");
   await page.setContent(fixture);
   const open=page.locator("#menuButton"),close=page.locator("#closeMenuButton"),drawer=page.locator("#sideMenu");
   const box=await open.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44,name+" open target "+width);
   assert.equal(await drawer.evaluate(e=>e.inert),true);
   await open.click();assert.equal(await open.getAttribute("aria-expanded"),"true",name+" drawer open "+width);assert.equal(await close.evaluate(e=>e===document.activeElement),true);
   const c=await close.boundingBox();assert.ok(c&&c.width>=44&&c.height>=44&&c.x>=0&&c.x+c.width<=width+1,name+" close target "+width);
   for(const link of await drawer.locator(".menu-link:visible").all()){const b=await link.boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1,name+" menu bounds "+width);assert.ok(await link.evaluate(e=>e.scrollWidth<=e.clientWidth+2),name+" text overflow "+width)}
   await page.keyboard.press("Escape");assert.equal(await drawer.evaluate(e=>e.inert),true);assert.equal(await open.evaluate(e=>e===document.activeElement),true);
   if(controls[name])for(const el of await page.locator(controls[name]).all()){if(!await el.isVisible())continue;const b=await el.boundingBox();assert.ok(b&&b.height>=44&&b.x>=-1&&b.x+b.width<=width+1,name+" control "+width+" "+await el.getAttribute("id")+" "+JSON.stringify(b));if(await el.evaluate(e=>e.matches("input,select,textarea")))assert.ok(await el.evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=16),name+" form font")}
   await page.close();
  }
 }
 console.log("PASS: seven menus, focus restoration, touch targets and visible form controls at 320/375/430/700. Isolated browser; no Firebase or external requests.");
}finally{await browser.close()}
