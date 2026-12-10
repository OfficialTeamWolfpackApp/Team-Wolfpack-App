import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
export async function exerciseRecognitionPanel({base,applicationId,ownerApplicationId,call,adminCtx,pub}){
 const {chromium}=require("playwright"),browser=await chromium.launch({headless:true});
 try{
  for(const [i,viewport] of [{width:1280,height:800},{width:375,height:820}].entries()){
   const page=await browser.newPage({viewport}),external=[];
   page.on("request",r=>{if(!r.url().startsWith(base+"/"))external.push(r.url())});
   const wait=msg=>page.getByText(msg,{exact:true}).waitFor();
   await page.goto(base+"/recognition-panel-preview.html");
   await page.locator("#identity").selectOption("synthetic-owner-0");await page.locator("#enter").click();await wait("Choose an application.");await page.locator("#application").selectOption(ownerApplicationId);await wait("Recognition refreshed.");
   assert.match(await page.locator("#certificate").innerText(),/partnership_2027_/);assert.equal(await page.locator("#consent").isVisible(),false);assert.equal(await page.locator("#issue").isVisible(),false);assert.equal(await page.locator("#certificate").getByText("WP27-CERT",{exact:false}).count(),0);await page.locator("#exit").click();
   await page.locator("#identity").selectOption("fixture-admin-2027");await page.locator("#enter").click();await wait("Choose an application.");await page.locator("#application").selectOption(applicationId);await wait("Recognition refreshed.");
   if(i===0){
    await page.locator("#entitlement").fill("SYN-ENTITLEMENT");await page.locator("#confirmed").check();await page.locator("#issueReason").fill("Synthetic issue review");await page.locator("#issue button").click();await wait("Recognition record saved.");
    assert.match(await page.locator("#certificate").innerText(),/WP27-CERT-/);
    await page.locator("#decision").selectOption("grant");await page.locator("#display").fill("Synthetic public partner");await page.locator("#evidence").fill("SYN-CONSENT");await page.locator("#reason").fill("Synthetic consent");await page.locator("#confirmChange").check();await page.locator("#consent button").click();await wait("Recognition decision saved.");
    assert.equal((await call("recognition/public",pub,{applicationId})).displayName,"Synthetic public partner");
    await page.locator("#decision").selectOption("withdraw");await page.locator("#reason").fill("Synthetic withdrawal");await page.locator("#confirmChange").check();await page.locator("#consent button").click();await wait("Recognition decision saved.");assert.equal(await call("recognition/public",pub,{applicationId}),null);
   }else{
    await page.locator("#decision").selectOption("revoke");await page.locator("#reason").fill("Synthetic revocation");await page.locator("#confirmChange").check();await page.locator("#consent button").click();await wait("Recognition decision saved.");
    assert.equal((await call("recognition/private",adminCtx,{applicationId})).status,"revoked");assert.equal(await page.locator("#consent").isVisible(),false);
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(external,[]);
   await page.locator("#exit").click();assert.equal(await page.locator("#certificate").innerText(),"");await page.close();
  }
  console.log("PASS: desktop/mobile actual loopback API certificate preview, issue, consent grant/withdrawal, revocation, owner badge projection, exit clearing and no external requests.");
 }finally{await browser.close()}
}
