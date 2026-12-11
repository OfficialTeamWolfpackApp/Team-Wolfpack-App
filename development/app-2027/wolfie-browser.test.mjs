import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)("playwright");
const dir=resolve(process.argv[2]||".");
const pages=["home.html","pack.html","mrs-wolfie.html","sponsors.html","admin-dashboard.html","admin-fights.html"];
const markup=Object.fromEntries(await Promise.all(pages.map(async p=>[p,await readFile(resolve(dir,p),"utf8")])));
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const selectors={"home.html":"#homeQuickAccess a","pack.html":"section[aria-labelledby=teamWolfieHubTitle] a","mrs-wolfie.html":"section[aria-labelledby=wolfieProfileHubTitle] a,section[aria-labelledby=wolfiePartnershipTitle] a","sponsors.html":".wolfie-profile-return","admin-dashboard.html":".wolfie-admin-guide a,#admin-mrs-wolfie .control-card","admin-fights.html":".wolfie-fight-source a"};
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.abort());
  for(const name of pages){
   await page.setContent(markup[name].replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,""));
   if(name==="admin-dashboard.html"){assert.equal(await page.locator("#dashboard").isVisible(),false);await page.locator("#dashboard").evaluate(e=>e.classList.add("show"))}
   if(name==="admin-fights.html"){assert.equal(await page.locator("#managerContent").isVisible(),false);await page.locator("#managerContent").evaluate(e=>e.style.display="block")}
   const targets=page.locator(selectors[name]);assert.ok(await targets.count(),name);
   for(const target of await targets.all()){
    const b=await target.boundingBox();assert.ok(b&&b.height>=44&&b.x>=-1&&b.x+b.width<=width+1,name+" touch/overflow "+width+" "+JSON.stringify(b)+" "+await target.getAttribute("href"));
    assert.ok(await target.evaluate(e=>e.scrollWidth<=e.clientWidth+2),name+" text overflow "+width);
   }
   if(name==="mrs-wolfie.html"){assert.equal(await page.locator("#wolfieDecidedTotal").textContent(),"3");assert.equal(await page.locator("#wolfieOfflineNotice").isVisible(),false);assert.equal(await page.locator("h1").count(),1);assert.equal(await page.locator("#wolfieUpcomingTitle").count(),1)}
  }
  await page.close();
 }
 console.log("PASS: V46 profile, navigation, partnership and admin touch targets at 1280/700/375/320. All page scripts disabled and external requests blocked.");
}finally{await browser.close()}
