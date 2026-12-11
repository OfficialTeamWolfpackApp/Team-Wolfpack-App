import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","admin-notifications.html"),"utf8")).replace(/\r\n?/g,"\n");
const review=html.match(/\/\/ WOLFPACK ADMIN NOTIFICATION REVIEW START([\s\S]*?)\/\/ WOLFPACK ADMIN NOTIFICATION REVIEW END/)?.[1];
const events=html.slice(html.indexOf("notificationType.addEventListener('change',invalidateNotificationReview)"),html.indexOf("/* =========================\n   AUTH",html.indexOf("notificationType.addEventListener('change',invalidateNotificationReview)")));
assert.ok(review&&events);new vm.Script(review+events);assert.match(events,/session!==adminSession\|\|currentAdmin!==sender/);
if(process.argv.includes("--static")){console.log("PASS: notification composer and session-bound send syntax.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const fixture='const by=id=>document.getElementById(id);const notificationType=by("notificationType"),notificationTitle=by("notificationTitle"),notificationMessage=by("notificationMessage"),titleCounter=by("titleCounter"),messageCounter=by("messageCounter"),previewBrand=by("previewBrand"),previewTitle=by("previewTitle"),previewMessage=by("previewMessage"),sendButton=by("sendButton"),reviewed=by("notificationReviewed"),reviewStatus=by("notificationReviewStatus");let currentAdmin=null,adminSession=0,notificationSending=false;const auth={get currentUser(){return currentAdmin}};const allowedNotificationTypes=["ANNOUNCEMENT","NEWS","FIGHT UPDATE","FIGHT RESULT","TEAM UPDATE"],NOTIFICATION_URL="fixture";window.calls=[];window.confirm=()=>window.confirmed===true;window.alert=()=>{};const getIdToken=async()=>window.delayToken?await new Promise(r=>window.finishToken=r):"fixture";const fetch=async(url,options)=>{calls.push(JSON.parse(options.body));return {ok:true,json:async()=>({success:true,delivered:1,failed:0,removedInvalid:0})}};window.signIn=()=>{currentAdmin={uid:"fixture"};adminSession++;document.querySelector("#manager").classList.add("show");updateForm()};window.signOut=()=>{currentAdmin=null;adminSession++;clearNotificationDraft();document.querySelector("#manager").classList.remove("show")};';
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+fixture+review+events+"updateForm();</script></body>"));
  const send=page.locator("#sendButton"),checked=page.locator("#notificationReviewed"),title=page.locator("#notificationTitle"),message=page.locator("#notificationMessage");
  assert.ok(await send.isDisabled());await page.evaluate(()=>signIn());await title.fill("<Test>");await message.fill("Synthetic message");assert.ok(await send.isDisabled());assert.equal(await page.locator("#previewTitle").textContent(),"<Test>");
  await checked.check();assert.ok(await send.isEnabled());await message.fill("Edited message");assert.equal(await checked.isChecked(),false);assert.ok(await send.isDisabled());
  await checked.check();await send.click();assert.equal(await page.evaluate(()=>calls.length),0);await page.evaluate(()=>window.confirmed=true);await send.click();await page.waitForFunction(()=>calls.length===1);assert.deepEqual(await page.evaluate(()=>calls[0]),{notificationType:"ANNOUNCEMENT",title:"<Test>",message:"Edited message"});await page.waitForFunction(()=>document.querySelector("#notificationTitle").value==="");
  await title.fill("Second");await message.fill("Mock only");await checked.check();await page.evaluate(()=>window.delayToken=true);await send.click();await page.waitForFunction(()=>typeof finishToken==="function");await page.evaluate(()=>{signOut();finishToken("fixture")});assert.equal(await page.evaluate(()=>calls.length),1);assert.equal(await title.inputValue(),"");
  await page.evaluate(()=>signIn());const b=await page.locator(".notification-send-review").boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=width+1);await page.close();
 }
 console.log("PASS: preview review, edit invalidation, confirmation cancellation, exact mock send payload, sign-out race, draft clearing and mobile layout at 1280/700/375/320. No real push or Firebase.");
}finally{await browser.close()}
