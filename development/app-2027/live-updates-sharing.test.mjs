import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","updates.html"),"utf8");
const basic=html.slice(html.indexOf("function safeText(value)"),html.indexOf("// WOLFPACK FEED FILTER START"));
const render=html.match(/\/\/ WOLFPACK FEED FILTER START([\s\S]*?)\/\/ WOLFPACK FEED FILTER END/)?.[1];
const controls=html.match(/\/\/ WOLFPACK FEED CONTROLS START([\s\S]*?)\/\/ WOLFPACK FEED CONTROLS END/)?.[1];
const ctx=vm.createContext({URLSearchParams});vm.runInContext(basic+render,ctx);
assert.equal(ctx.readUpdateId("?update=abc-123_"),"abc-123_");
assert.equal(ctx.readUpdateId("?update=../../private"),"");
assert.equal(ctx.announcementPath("abc-123_"),"updates.html?update=abc-123_");
assert.equal(ctx.announcementPath("bad/id"),"");
if(process.argv.includes("--static")){console.log("PASS: share paths and direct update identifier validation.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.abort());
  const setup='const updatesFeed=document.querySelector("#updatesFeed");let allUpdates=[],currentFilter="all",currentSearch="",feedReady=true,feedFailed=false;function clearCommunityListeners(){}function attachCommunity(){}\n';
  const seed='allUpdates=prepareUpdates({one:{title:"Published one",type:"news"},two:{title:"Published two",type:"fight"},draft:{title:"Private draft",published:false}});window.openFixture=id=>{directUpdateId=id;renderUpdates()};openFixture("two");';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+setup+basic+render+controls+seed+"</script></body>"));
  assert.equal(await page.locator(".update-card").count(),1);
  assert.equal(await page.locator(".update-title").textContent(),"Published two");
  assert.equal(await page.locator(".announcement-share a").getAttribute("href"),"updates.html?update=two");
  assert.equal(await page.locator(".shared-update-back").getAttribute("href"),"updates.html");
  await page.evaluate(()=>window.openFixture("draft"));
  assert.equal(await page.locator(".update-card").count(),0);assert.match(await page.locator("#updateResults").textContent(),/unavailable/);
  await page.locator('[data-filter="all"]').click();assert.equal(await page.locator(".update-card").count(),2);
  assert.equal(await page.locator(".shared-update-back").count(),0);
  for(const button of await page.locator(".announcement-share button").all()){const b=await button.boundingBox();assert.ok(b&&b.height>=44)}
  await page.close();
 }
 console.log("PASS: direct announcement view, published-only gate, missing/draft state, return to all, share link and mobile touch targets at 1280/375/320. Synthetic data; no Firebase or external sharing.");
}finally{await browser.close()}
