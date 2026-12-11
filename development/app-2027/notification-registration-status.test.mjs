import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const dir=resolve(process.argv[2]||".");
const html=(await readFile(resolve(dir,"home.html"),"utf8")).replace(/\r\n?/g,"\n");
const module=await readFile(resolve(dir,"notifications.js"),"utf8");
const logic=html.match(/\/\/ WOLFPACK NOTIFICATION STATUS START([\s\S]*?)\/\/ WOLFPACK NOTIFICATION STATUS END/)?.[1];assert.ok(logic);new vm.Script(logic);
assert.doesNotMatch(html,/window\.teamWolfpackFCMToken|restoreNotifications\(\)/);assert.match(module,/teamWolfpackNotificationsReady/);
if(process.argv.includes("--static")){console.log("PASS: single notification registration path and status controller syntax.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const mock='window.permission="default";window.registered=false;window.calls=0;window.fail=false;Object.defineProperty(window,"Notification",{configurable:true,value:{get permission(){return window.permission}}});window.TeamWolfpackNotifications={status:()=>({registered:window.registered}),enable:async()=>{window.calls++;if(window.fail)return {success:false,reason:"SECRET_FIXTURE"};window.permission="granted";window.registered=true;return {success:true}}};window.refresh=()=>window.dispatchEvent(new Event("focus"));';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+mock+logic+"</script></body>"));
  const button=page.locator("#notificationButton"),status=page.locator("#notificationText");
  assert.equal(await button.textContent(),"ENABLE");assert.equal(await page.evaluate(()=>calls),0);
  await page.evaluate(()=>{permission="granted";refresh()});assert.equal(await button.textContent(),"COMPLETE SETUP");
  await page.evaluate(()=>{fail=true});await button.click();await page.waitForFunction(()=>document.querySelector("#notificationButton").textContent==="TRY AGAIN");assert.doesNotMatch(await status.textContent(),/SECRET_FIXTURE/);
  await page.evaluate(()=>{fail=false});await button.click();await page.waitForFunction(()=>document.querySelector("#notificationButton").textContent==="REGISTERED ✓");assert.match(await status.textContent(),/not guaranteed/);
  await page.evaluate(()=>{permission="denied";refresh()});assert.equal(await button.textContent(),"BLOCKED");assert.ok(await button.isDisabled());
  await page.evaluate(()=>{delete window.Notification;refresh()});assert.equal(await button.textContent(),"NOT SUPPORTED");
  const b=await button.boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=width+1);assert.equal(await page.evaluate(()=>calls),2);
  await page.close();
 }
 console.log("PASS: permission versus registration, explicit setup, safe error/retry, blocked/unsupported states and mobile layout at 1280/700/375/320. Mock API; no real permission prompt, registration or push.");
}finally{await browser.close()}
