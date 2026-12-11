import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
const root=resolve(process.argv[2]||"."),names=["home.html","pack.html","fights.html","updates.html","live.html","gallery.html","merch.html","contact.html","socials.html","about.html","mrs-wolfie.html","mr-wolfie.html","greig-sloan.html","billy-burton.html","bry-kelly.html","kelly-mcsporran.html","richard-davies.html","sponsors.html","supporter-profile.html","sponsorship-application.html","sponsorship-packages.html","supporter-packages.html","creator-packages.html","brand-partner-packages.html","sponsorship-apply.html","partnership-recognition.html","admin-dashboard.html","admin-fights.html","admin-notifications.html","admin-updates.html","admin-gallery.html","admin-tickets.html","admin-profiles.html","admin-sponsors.html","admin-mrs-wolfie.html","admin-mrs-wolfie-fights.html","admin-mrs-wolfie-updates.html"];
const pages=Object.fromEntries(await Promise.all(names.map(async name=>[name,await readFile(resolve(root,name),"utf8")])));
for(const [name,source] of Object.entries(pages))assert.match(source,/POST-LAUNCH UI READABILITY START/,name);
const sponsorPages=["sponsors.html","sponsorship-application.html","sponsorship-packages.html","supporter-packages.html","creator-packages.html","brand-partner-packages.html","sponsorship-apply.html","partnership-recognition.html"];
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const selectors={
 "home.html":".fight-button,.home-ticket-button,.live-all-button,.website-button,.fighter-status-button,.notification-panel .notification-button,.notification-panel .wolfpack-support-buttons button",
 "fights.html":".details-button,.ticket-button,.fight-supporter-actions a,.fight-supporter-actions button",
 "updates.html":".filter-button,.announcement-share a,.announcement-share button,.shared-update-back",
 "merch.html":".cta-button","contact.html":".contact-button",
 "sponsors.html":".hub-nav a,.package-enquire,.support-way-card a,.interactive-support-button,.social-button,.cta-button",
 "sponsorship-apply.html":".package-poster-links a,.form-navigation a,.form-action-row button,.reset-button,#downloadEnquiry",
 "partnership-recognition.html":"header a,.actions a,.actions button"
};
for(const name of ["sponsorship-application.html","sponsorship-packages.html","supporter-packages.html","creator-packages.html","brand-partner-packages.html"])selectors[name]=".header-links a,.poster-page-nav a,.package-enquire";
for(const name of ["mrs-wolfie.html","mr-wolfie.html","greig-sloan.html","billy-burton.html","bry-kelly.html","kelly-mcsporran.html","richard-davies.html"])selectors[name]=".back";
const whiteSelectors={
 "sponsors.html":".content-label,.team-section-label,.sponsor-type,.cta-label,.hub-eyebrow,.hub-premium-brand,.hub-premium-stats span,.support-way-number,.interactive-support-label,.package-tag,.package-price span,.package-finder-controls label,.sponsor-showcase-controls label,.package-benefits li",
 "sponsorship-apply.html":".tag,.hint,.notice,.selection-summary p,.package-showcase p,.package-badges span,.hero-feature,.form-action-status,main label",
 "partnership-recognition.html":".muted,small,.notice,.badge b,.badge p"
};
for(const name of sponsorPages.filter(n=>!whiteSelectors[n]))whiteSelectors[name]=".brand small,.package-tag,.package-price span,.poster-page-intro,.poster-page-disclaimer,.package-disclaimer,.package-benefits li,.comparison-controls label";
try{
 for(const width of [320,375,768,1280]){
  const page=await browser.newPage({viewport:{width,height:850}});await page.route("**/*",r=>r.abort());
  for(const [name,source] of Object.entries(pages)){
   await page.setContent(source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,""));
   const visible=selectors[name]?await page.locator(selectors[name]).all():[];
   for(const el of visible){if(!await el.isVisible())continue;const box=await el.boundingBox();const info=await el.evaluate(e=>({text:e.textContent.trim().slice(0,70),font:parseFloat(getComputedStyle(e).fontSize),scroll:e.scrollWidth,client:e.clientWidth}));assert.ok(box&&box.height>=44&&box.x>=-1&&box.x+box.width<=width+1,name+" "+width+" "+JSON.stringify({box,info}));assert.ok(info.font>=13,name+" "+JSON.stringify(info));assert.ok(info.scroll<=info.client+2,name+" button text overflow "+JSON.stringify(info))}
   if(whiteSelectors[name]){
    const details=await page.locator(whiteSelectors[name]).all();let tested=0;
    for(const el of details){if(!await el.isVisible()||!(await el.textContent()).trim())continue;const s=await el.evaluate(e=>({color:getComputedStyle(e).color,font:parseFloat(getComputedStyle(e).fontSize),text:e.textContent.trim().slice(0,80)}));assert.equal(s.color,"rgb(255, 255, 255)",name+" "+JSON.stringify(s));assert.ok(s.font>=13,name+" "+JSON.stringify(s));tested++}assert.ok(tested>0,name+" visible readable content");
   }
  }
  await page.close();
 }
 console.log("PASS: post-launch CSS on 37 reviewed pages, visible sponsorship detail text white and readable, selected real public buttons fit and meet 44px targets at 320/375/768/1280. No live actions.");
}finally{await browser.close()}
