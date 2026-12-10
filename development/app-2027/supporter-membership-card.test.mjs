import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
const html=await readFile(resolve(process.argv[2]||".","supporter-account.html"),"utf8");
const card=html.match(/<section class="member-card"[\s\S]*?<\/section>/)?.[0];
assert.ok(card);assert.ok(html.indexOf(card)<html.indexOf('<section class="featured-badges"'));
for(const id of ["cardMemberName","cardMemberRole","cardFooterRole","cardAvatarImage","cardAvatarDefault","membershipCardHeading"])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
if(process.argv.includes("--static")){console.log("PASS: membership card structure and existing data bindings.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,430,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,""));
  const card=page.getByRole("region",{name:"DIGITAL MEMBER CARD"});
  assert.equal(await card.isVisible(),false);
  await page.evaluate(()=>{document.querySelector("#authPanel").classList.add("hidden");document.querySelector("#profilePanel").classList.remove("hidden")});
  assert.ok(await card.isVisible());
  assert.ok(await card.locator("#cardAvatarDefault").isVisible());
  assert.equal(await card.locator("#cardAvatarImage").isVisible(),false);
  assert.equal(await card.locator("#cardMemberRole").textContent(),"PACK MEMBER");
  for(const [name,role] of [["Example Supporter","PACK MEMBER"],["Alexandra Long-Name Example Supporter","OFFICIAL TEAM MEMBER • CORNER TEAM"],["ABCDEFGHIJKLMNOPQRSTUVWXYZABCDEFGHIJKLMN","MANAGEMENT ASSIGNED ROLE WITH LONG TEXT"]]){
   await page.evaluate(([n,r])=>{document.querySelector("#cardMemberName").textContent=n;document.querySelector("#cardMemberRole").textContent=r;document.querySelector("#cardFooterRole strong").textContent=r},[name,role]);
   assert.equal(await card.locator("#cardMemberName").textContent(),name);
   assert.equal(await card.locator("#cardMemberRole").textContent(),role);
   const overflow=await card.evaluate(el=>{const b=el.getBoundingClientRect();return [...el.querySelectorAll(".member-card-head,.member-card-body,.member-card-footer,.card-name,.card-role,.card-motto,.member-card-photo")].filter(e=>e.getClientRects().length).some(e=>{const c=e.getBoundingClientRect();return c.left<b.left-1||c.right>b.right+1||e.scrollWidth>e.clientWidth+2})});
   assert.equal(overflow,false,"Card content overflow at "+width);
  }
  await page.evaluate(()=>{const img=document.querySelector("#cardAvatarImage");img.src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='112'%3E%3Crect width='90' height='112' fill='blue'/%3E%3C/svg%3E";img.classList.remove("hidden");document.querySelector("#cardAvatarDefault").classList.add("hidden")});
  assert.ok(await card.locator("#cardAvatarImage").isVisible());assert.equal(await card.locator("#cardAvatarDefault").isVisible(),false);
  await page.close();
 }
 console.log("PASS: membership card at 1280/700/430/375/320, signed-out gate, long name/role wrapping, default and synthetic avatar, existing role display. No Firebase or real account actions.");
}finally{await browser.close()}
