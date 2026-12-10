import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const root=process.argv[2]||".";
const pages=["fights.html","updates.html","pack.html","sponsors.html","gallery.html","merch.html","live.html","contact.html","socials.html","about.html"];
const home=await readFile(resolve(root,"home.html"),"utf8");
const drawer=h=>h.match(/<aside\s+id="sideMenu"[\s\S]*?<\/aside>/)?.[0];
const publicLinks=h=>[...drawer(h).matchAll(/<a class="menu-link(?: active)?" href="([^"]+)"/g)].map(m=>m[1]);
const expected=publicLinks(home);
assert.equal(expected.length,14);
const fixtures=[];
for(const name of pages){
 const html=await readFile(resolve(root,name),"utf8");
 const script=html.match(/\/\* WOLFPACK ACCESSIBLE DRAWER START \*\/([\s\S]*?)\/\* WOLFPACK ACCESSIBLE DRAWER END \*\//)?.[1];
 assert.ok(script,name);new vm.Script(script);
 assert.deepEqual(publicLinks(html),expected,name);
 assert.equal((drawer(html).match(/class="menu-link active"/g)||[]).length,1,name);
 assert.ok(drawer(html).includes('href="'+name+'" aria-current="page"'),name);
 assert.ok(drawer(html).includes('id="adminMenuSection"'),name);
 fixtures.push({name,html,script});
}
if(process.argv.includes("--static")){console.log("PASS: ten page drawer scripts, identical public destinations and unique current page (static).");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const {name,html,script} of fixtures){
  for(const width of [1280,375,320]){
   const page=await browser.newPage({viewport:{width,height:820}});
   await page.route("**/*",r=>r.abort());
   await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+script+"</script></body>"));
   const trigger=page.locator("#menuButton"),drawer=page.locator("#sideMenu"),close=page.locator("#closeMenuButton");
   assert.equal(await drawer.evaluate(e=>e.inert),true,name);
   assert.equal(await drawer.getAttribute("aria-hidden"),"true");
   assert.equal(await trigger.getAttribute("aria-controls"),"sideMenu");
   await trigger.click();
   assert.equal(await trigger.getAttribute("aria-expanded"),"true");
   assert.equal(await drawer.evaluate(e=>e.inert),false);
   assert.equal(await close.evaluate(e=>e===document.activeElement),true);
   assert.equal(await page.locator("main").evaluate(e=>Boolean(e.closest("[inert]"))),true,name);
   assert.equal(await drawer.locator('[aria-current="page"]').count(),1);
   assert.equal(await drawer.locator('[aria-current="page"]').getAttribute("href"),name);
   assert.ok(await page.evaluate(()=>Array.from(document.body.children).filter(e=>!e.matches("#sideMenu,#menuBackdrop,script,style,link,template")).every(e=>e.inert)),name+" background");
   await page.keyboard.press("Shift+Tab");
   assert.ok(await drawer.evaluate(e=>e.contains(document.activeElement)&&document.activeElement.id!=="closeMenuButton"));
   await page.keyboard.press("Tab");
   assert.equal(await close.evaluate(e=>e===document.activeElement),true);
   await page.keyboard.press("Escape");
   assert.equal(await drawer.evaluate(e=>e.inert),true);
   assert.equal(await trigger.evaluate(e=>e===document.activeElement),true);
   assert.equal(await page.locator("main").evaluate(e=>Boolean(e.closest("[inert]"))),false);
   await trigger.click();await close.click();
   assert.equal(await trigger.getAttribute("aria-expanded"),"false");
   await page.close();
  }
  console.log("PASS: "+name+" drawer at 1280/375/320");
 }
 console.log("PASS: ten consistent public menus, current-page labels, focus trap, Escape, close and inert background. Other scripts disabled; no external requests.");
}finally{await browser.close()}
