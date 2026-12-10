import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
export async function exerciseAdminCentre({base,applicationId,ownerUid}){
 const {chromium}=require("playwright"),browser=await chromium.launch({headless:true});
 try{
  for(const [i,viewport] of [{width:1280,height:800},{width:375,height:820}].entries()){
   const page=await browser.newPage({viewport}),external=[];
   page.on("request",r=>{if(!r.url().startsWith(base+"/"))external.push(r.url())});
   const wait=t=>page.getByText(t,{exact:true}).waitFor();
   await page.goto(base+"/admin-centre-preview.html");
   await page.locator("#identity").selectOption("synthetic-owner-0");await page.locator("#enter").click();await wait("Request stopped: ADMIN_REQUIRED");assert.equal(await page.locator("#overview").isVisible(),false);await page.locator("#exit").click();
   await page.locator("#identity").selectOption("fixture-admin-2027");await page.locator("#enter").click();await wait("Choose an application.");await page.locator("#application").selectOption(applicationId);await wait("Application refreshed.");
   if(i===0){
    await page.locator("#status").selectOption("approved");await page.locator("#reviewReason").fill("Synthetic administrator review");await page.locator("#decision button").click();await wait("Application review saved.");
    await page.locator("#cash").fill("75.00");await page.locator("#benefits").fill("Synthetic agreed benefits");await page.locator("#draftReason").fill("Synthetic draft");await page.locator("#agreement button").click();await wait("Agreement draft saved.");
    await page.locator("#actionReason").fill("Synthetic offer sent");await page.locator("#agreementAction button").click();await wait("Agreement review saved.");
    await page.locator("#signature").fill("SYN-SIGNED");await page.locator("#confirmSign").check();await page.locator("#actionReason").fill("Synthetic signed review");await page.locator("#agreementAction button").click();await wait("Agreement review saved.");
    await page.locator("#ownerUID").fill(ownerUid);await page.locator("#identityEvidence").fill("SYN-ID");await page.locator("#linkReason").fill("Synthetic identity review");await page.locator("#confirmIdentity").check();await page.locator("#tracking button").click();await wait("Account association saved.");
   }
   assert.match(await page.locator("#details").innerText(),/Agreement: signed/);assert.match(await page.locator("#details").innerText(),/Tracking: linked/);
   assert.equal(await page.locator("#decision").isVisible(),false);
   assert.equal(await page.locator("nav a").count(),3);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(external,[]);
   await page.locator("#exit").click();assert.equal(await page.locator("#details").innerText(),"");await page.close();
  }
  console.log("PASS: desktop/mobile connected administrator centre, owner denial, application decision, agreement draft/send/sign and account association via actual loopback API.");
 }finally{await browser.close()}
}
