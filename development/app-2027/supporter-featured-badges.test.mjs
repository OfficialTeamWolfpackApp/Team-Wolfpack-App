import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const root=resolve(process.argv[2]||".");
const html=await readFile(resolve(root,"member-badges.html"),"utf8");
const profile=await readFile(resolve(root,"supporter-account.html"),"utf8");
const picker=html.match(/\/\/ WOLFPACK FEATURED PICKER START([\s\S]*?)\/\/ WOLFPACK FEATURED PICKER END/)?.[1];
const display=html.match(/function displayBadge\(parent,id\)\{[^\n]+\}/)?.[0];
assert.ok(picker&&display);new vm.Script(picker+display);
assert.match(profile,/featuredIds.length\+" of 4 featured."/);
assert.match(profile,/awarded\[id\]===true/);
if(process.argv.includes("--static")){console.log("PASS: badge presentation syntax and awarded filtering.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const fixtureScript=`const $=id=>document.getElementById(id);const badgeIcons={},badgeLabels={};let selectedFeatured=[],earnedForSelection=[];${display}\n${picker}\nrenderFeatured();window.seedBadges=()=>{earnedForSelection=["first","second","third","fourth","fifth"];renderFeatured()};`;
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+fixtureScript+"</script></body>"));
  const personal=page.locator("#personalRewards");
  assert.equal(await personal.isVisible(),false);
  await personal.evaluate(e=>e.hidden=false);
  assert.equal(await page.locator("#saveFeatured").isDisabled(),true);
  assert.match(await page.locator("#featuredPicker").textContent(),/Earn a badge/);
  await page.evaluate(()=>window.seedBadges());
  const checks=page.locator("#featuredPicker input");
  assert.equal(await checks.count(),5);
  for(let i=0;i<4;i++){
   await checks.nth(i).focus();await page.keyboard.press("Space");
   assert.equal(await checks.nth(i).isChecked(),true);
   assert.equal(await checks.nth(i).evaluate(e=>e===document.activeElement),true);
  }
  assert.equal(await page.locator("#featuredCount").textContent(),"4 of 4 selected — limit reached");
  assert.equal(await checks.nth(4).isDisabled(),true);
  assert.equal(await page.locator("#featuredBadges .badge").count(),4);
  await checks.nth(1).focus();await page.keyboard.press("Space");
  assert.equal(await checks.nth(1).isChecked(),false);assert.equal(await checks.nth(4).isDisabled(),false);
  await checks.nth(4).click();assert.equal(await page.locator("#featuredBadges .badge").count(),4);
  assert.equal(await page.locator("#featuredFeedback").textContent(),"Unsaved changes");
  const bounds=await page.locator("#featuredPicker").boundingBox();
  for(const label of await page.locator(".featured-choice").all()){
   const box=await label.boundingBox();assert.ok(box&&box.height>=44&&box.x>=bounds.x-1&&box.x+box.width<=bounds.x+bounds.width+1);
  }
  await page.close();
 }
 console.log("PASS: earned-only featured badge fixture, four-badge limit, deselection/reselection, keyboard focus, empty and signed-out states, responsive choices at 1280/700/375/320. No Firebase or badge writes.");
}finally{await browser.close()}
