import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","sponsorship-apply.html"),"utf8")).replace(/\r\n?/g,"\n");
assert.match(html,/const LIVE_SUBMISSIONS_ENABLED=false;/);assert.match(html,/const SUBMISSION_URL='';/);assert.match(html,/const ENABLED_PROGRAMMES=\[\]/);
const logic=html.match(/\/\/ WOLFPACK MANUAL ENQUIRY START([\s\S]*?)\/\/ WOLFPACK MANUAL ENQUIRY END/)?.[1];assert.ok(logic);new vm.Script(logic);
if(process.argv.includes("--static")){console.log("PASS: manual review syntax and disabled submission gates.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820},acceptDownloads:true});
  await page.route("**/*",r=>r.request().isNavigationRequest()&&r.request().url().startsWith("https://fixture.invalid/sponsorship-apply.html")?r.fulfill({contentType:"text/html",body:html}):r.abort());
  await page.goto("https://fixture.invalid/sponsorship-apply.html?package=2027-product-partner");
  await page.waitForFunction(()=>document.querySelector("#packageChoice").value==="2027-product-partner");
  assert.equal(await page.locator("#type").inputValue(),"brand");assert.match(await page.locator("#packageReference").textContent(),/2027-product-partner/);
  assert.match(await page.locator("#manualReview").textContent(),/product value: £50.00/);assert.ok(await page.locator("#submitButton").isDisabled());
  await page.locator("#amount").fill("25");assert.match(await page.locator("#manualReview").textContent(),/Check the proposed contribution/);
  await page.locator("#amount").fill("75");assert.match(await page.locator("#manualReview").textContent(),/product value: £75.00/);
  await page.locator("#fullName").fill("Example Test");await page.locator("#businessName").fill("Example Brand");await page.locator("#email").fill("example@fixture.invalid");await page.locator("#location").fill("Example Town");await page.locator("#contributionType").selectOption("product");await page.locator("#bio").fill("Synthetic product enquiry");await page.locator("#contactConsent").check();
  await page.locator("#website").fill("https://user:pass@fixture.invalid");await page.locator("#downloadEnquiry").click();assert.match(await page.locator("#status").textContent(),/without login details/);
  await page.locator("#website").fill("https://fixture.invalid");
  const pending=page.waitForEvent("download");await page.locator("#downloadEnquiry").click();const dl=await pending;const content=await readFile(await dl.path(),"utf8");assert.match(content,/Not submitted/);assert.match(content,/2027-product-partner/);assert.match(content,/£75.00/);assert.match(content,/Example Test/);assert.match(await page.locator("#status").textContent(),/has not been sent/);
  await page.locator("button[type=reset]").click();await page.waitForFunction(()=>document.querySelector("#manualReview").textContent.includes("Choose your package"));assert.equal(await page.locator("#fullName").inputValue(),"");
  for(const item of await page.locator(".manual-journey,#downloadEnquiry").all()){const b=await item.boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=width+1)}
  await page.goto("https://fixture.invalid/sponsorship-apply.html?package=invalid");await page.waitForFunction(()=>document.querySelector("#packageReference").textContent.includes("not recognised"));assert.ok(await page.locator("#submitButton").isDisabled());await page.close();
 }
 console.log("PASS: package deep-link, indicative contribution review, invalid package and credential URL rejection, local synthetic enquiry download, reset and mobile layout at 1280/700/375/320. No submissions, external messages or Firebase.");
}finally{await browser.close()}
