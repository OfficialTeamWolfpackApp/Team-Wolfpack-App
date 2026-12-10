import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const require=createRequire(import.meta.url),{chromium}=require("playwright");
const dir=resolve(process.argv[2]||"."),names=["home.html","pack.html","greig-sloan.html"];
const html=Object.fromEntries(await Promise.all(names.map(async n=>[n,await readFile(resolve(dir,n),"utf8")])));
const origin="http://127.0.0.1:19019";
if(process.env.WOLFPACK_LOGIC_ONLY!=="1"){
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,375,320]){
  // No page JavaScript, no real assets/auth/data. Verify rendered current-role markup only.
  const page=await browser.newPage({viewport:{width,height:820},javaScriptEnabled:false});
  await page.route("**/*",async route=>{
   const u=new URL(route.request().url());
   if(u.origin===origin&&Object.hasOwn(html,u.pathname.slice(1))){await route.fulfill({contentType:"text/html; charset=utf-8",body:html[u.pathname.slice(1)]});return}
   await route.abort();
  });
  await page.goto(origin+"/home.html");
  assert.equal(await page.locator("#nextFightImage").getAttribute("src"),"zoey-james.jpg");
  assert.equal(await page.locator("#nextFightCard").isVisible(),false);
  assert.match(await page.locator("#nextUpList").innerText(),/CHECKING UPCOMING FIGHTS/);
  assert.equal(await page.locator("#nextUpList .next-item").count(),0);
  await page.goto(origin+"/pack.html");
  const card=page.locator('a.member-card[href="greig-sloan.html"]');
  assert.match(await card.locator(".member-status").innerText(),/CORNER TEAM/);
  assert.match(await card.locator(".member-role").innerText(),/Corner Team/);
  assert.match(await card.getAttribute("aria-label"),/corner team profile/i);
  await card.click();await page.waitForURL(origin+"/greig-sloan.html");
  assert.equal(await page.locator("#publicProfileRole").innerText(),"Corner Team");
  assert.match(await page.locator(".photo-team").innerText(),/CORNER TEAM/);
  assert.equal(await page.locator("#firebaseUpcomingFights").isVisible(),false);
  assert.equal(await page.locator("#firebasePastFights").count(),1);
  await page.close();
 }
 console.log("PASS: desktop/mobile roster markup, neutral home fallback, profile navigation and historical fight container retained. All external requests blocked; JavaScript disabled.");
}finally{await browser.close()}
}
// Execute the actual homepage coordinator in a sandbox with synthetic records, never Firebase.
const home=html["home.html"];
const from=home.indexOf("function getFightFighterId(f)"),to=home.indexOf("const fightsRef = ref(database",from);
assert.ok(from>=0&&to>from);
const greig={fighterId:"greig-sloan",status:"UPCOMING",date:"2027-03-01",opponent:"Synthetic"};
const staleMrs={fighterId:"mrs-wolfie",status:"UPCOMING",date:"2027-02-01",opponent:"Old"};
const mrs={fighterId:"mrs-wolfie",status:"UPCOMING",date:"2027-03-27",opponent:"Synthetic"};
const postponed={fighterId:"greig-sloan",status:"POSTPONED",date:"2026-09-19",opponent:"Historical"};
let shown,upcoming,history;
const sandbox={fightsLoaded:true,fighterStatusesLoaded:true,sharedFightsLoaded:true,latestFights:[greig,staleMrs],latestPostponedFights:[postponed],latestSharedFights:[mrs],latestFighterStatuses:{},fighterName:f=>f.fighterId,fightTime:f=>Date.parse(f.date),renderNextFight:f=>shown=f,renderNextUp:f=>upcoming=Array.from(f),renderHomePostponedFights:f=>history=Array.from(f)};
vm.runInNewContext(home.slice(from,to)+"\nupdateHomepageFights();",sandbox,{timeout:1000});
assert.equal(shown,mrs);assert.deepEqual(upcoming,[mrs]);assert.deepEqual(history,[postponed]);
sandbox.latestSharedFights=[];vm.runInNewContext(home.slice(from,to)+"\nupdateHomepageFights();",sandbox,{timeout:1000});
assert.equal(shown,null);assert.equal(upcoming.length,0);
console.log("PASS: actual homepage coordinator excludes stale Greig and RTDB Mrs Wolfie upcoming records; shared confirmed selection and empty state retained; postponed history preserved.");
