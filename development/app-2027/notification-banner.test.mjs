import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","home.html"),"utf8")).replace(/\r\n?/g,"\n");
const logic=html.match(/\/\/ WOLFPACK NOTIFICATION BANNER START([\s\S]*?)\/\/ WOLFPACK NOTIFICATION BANNER END/)?.[1];assert.ok(logic);new vm.Script(logic);assert.doesNotMatch(logic,/setTimeout/);
if(process.argv.includes("--static")){console.log("PASS: accessible notification banner syntax and no forced timeout.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  const fixture=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+logic+"</script></body>");
  await page.route("**/*",r=>r.request().isNavigationRequest()&&r.request().url().startsWith("https://fixture.invalid/")?r.fulfill({contentType:"text/html",body:fixture}):r.abort());
  await page.goto("https://fixture.invalid/home.html");
  const banner=page.locator("#teamWolfpackPushBanner"),title=page.locator("#teamWolfpackPushTitle"),message=page.locator("#teamWolfpackPushMessage"),close=page.locator("#teamWolfpackPushClose"),view=page.locator("#teamWolfpackPushView");
  const emit=payload=>page.evaluate(detail=>window.dispatchEvent(new CustomEvent("teamWolfpackForegroundNotification",{detail})),payload);
  assert.equal(await banner.isVisible(),false);
  await page.locator("#notificationButton").focus();
  await emit({notification:{title:"<Example>",body:"Test notification"},targetURL:"./fights.html"});
  assert.equal(await title.textContent(),"<Example>");assert.equal(await message.textContent(),"Test notification");assert.ok(await banner.isVisible());assert.equal(await page.locator("#notificationButton").evaluate(e=>e===document.activeElement),true);
  await close.focus();await close.press("Escape");assert.equal(await banner.isVisible(),false);assert.equal(await page.locator("#notificationButton").evaluate(e=>e===document.activeElement),true);
  await emit({data:{title:"A".repeat(160),body:"B".repeat(800)},targetURL:"https://outside.invalid/path"});
  assert.equal((await title.textContent()).length,120);assert.equal((await message.textContent()).length,500);
  for(const el of [banner,view,close]){const b=await el.boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=width+1&&b.height>=44)}
  await view.press("Enter");await page.waitForURL("https://fixture.invalid/updates.html");
  await emit({data:{title:"Next"},targetURL:"./fights.html"});await page.locator("#teamWolfpackPushView").press("Enter");await page.waitForURL("https://fixture.invalid/fights.html");await page.close();
 }
 console.log("PASS: foreground banner, literal text, bounded long messages, persistent dismissal, Escape/focus restoration, safe destination fallback and touch controls at 1280/700/375/320. Synthetic events; no real notifications or Firebase.");
}finally{await browser.close()}
