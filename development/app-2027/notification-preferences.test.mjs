import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","home.html"),"utf8")).replace(/\r\n?/g,"\n");
const get=name=>html.match(new RegExp("// WOLFPACK NOTIFICATION "+name+" START([\\s\\S]*?)// WOLFPACK NOTIFICATION "+name+" END"))?.[1];
const prefs=get("PREFERENCES"),banner=get("BANNER");assert.ok(prefs&&banner);new vm.Script(prefs+banner);assert.doesNotMatch(prefs,/fetch\s*\(|requestPermission|deleteToken|\.enable\(/);
if(process.argv.includes("--static")){console.log("PASS: local-only banner preference and guidance syntax.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  const fixture=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+prefs+banner+"</script></body>");
  await page.route("**/*",r=>r.request().isNavigationRequest()&&r.request().url()==="https://fixture.invalid/home.html"?r.fulfill({contentType:"text/html",body:fixture}):r.abort());
  await page.goto("https://fixture.invalid/home.html");
  const setting=page.locator("#notificationBannerPreference"),notice=page.locator("#notificationPreferenceStatus"),popup=page.locator("#teamWolfpackPushBanner");
  const emit=()=>page.evaluate(()=>window.dispatchEvent(new CustomEvent("teamWolfpackForegroundNotification",{detail:{data:{title:"Synthetic"}}})));
  await page.locator(".notification-guidance summary").click();assert.ok(await setting.isChecked());
  await setting.uncheck();assert.match(await notice.textContent(),/push settings are unchanged/);await emit();assert.equal(await popup.isVisible(),false);
  await page.reload();await page.locator(".notification-guidance summary").click();assert.equal(await setting.isChecked(),false);
  await setting.check();await emit();assert.ok(await popup.isVisible());
  await page.locator("#teamWolfpackPushClose").press("Enter");assert.equal(await popup.isVisible(),false);
  await setting.uncheck();await emit();assert.equal(await popup.isVisible(),false);
  const b=await page.locator(".notification-guidance").boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=width+1);assert.equal(await page.locator(".notification-guidance a").getAttribute("href"),"updates.html");
  await page.close();
 }
 console.log("PASS: local banner preference persistence, suppressed/allowed synthetic banners, manual browser guidance, existing updates link and mobile layout at 1280/700/375/320. No push registration or Firebase.");
}finally{await browser.close()}
