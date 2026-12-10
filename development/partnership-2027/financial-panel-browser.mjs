import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
export async function exerciseFinancePanel({base,applicationId,finance,adminCtx}){
 const {chromium}=require("playwright"),browser=await chromium.launch({headless:true});
 try{
  for(const [i,viewport] of [{width:1280,height:800},{width:375,height:820}].entries()){
   const page=await browser.newPage({viewport}),external=[];
   page.on("request",r=>{if(!r.url().startsWith(base+"/"))external.push(r.url())});
   const wait=message=>page.getByText(message,{exact:true}).waitFor();
   await page.goto(base+"/financial-panel-preview.html");
   await page.locator("#identity").selectOption("synthetic-owner-0");await page.locator("#enter").click();await wait("Request stopped: ADMIN_REQUIRED");assert.equal(await page.locator("#ledger").isVisible(),false);await page.locator("#exit").click();
   await page.locator("#identity").selectOption("fixture-admin-2027");await page.locator("#enter").click();await wait("Choose an approved application.");await page.locator("#application").selectOption(applicationId);await wait("Ledger refreshed.");
   const original=await finance.summary(adminCtx,{applicationId});
   const ref="SYN-BROWSER-RECEIPT-"+i,refundRef="SYN-BROWSER-REFUND-"+i;
   async function record(reference,kind="receipt",receipt=""){
    await page.locator("#type").selectOption(kind);if(receipt)await page.locator("#original").selectOption(receipt);
    await page.locator("#amount").fill("1.00");await page.locator("#reference").fill(reference);await page.locator("#reason").fill("Synthetic browser entry");await page.locator("#record").click();
   }
   async function review(id,decision="verify"){
    await page.locator("#pending").selectOption(id);await page.locator("#decision").selectOption(decision);await page.locator("#reviewReason").fill("Synthetic manual review");
    if(decision==="verify"){await page.locator("#evidence").fill("SYN-BROWSER-EVIDENCE");await page.locator("#confirmed").check()}
    await page.locator("#reviewSubmit").click();await wait("Review saved.");
   }
   await record(ref);await wait("Pending record saved.");
   let s=await finance.summary(adminCtx,{applicationId}),receipt=s.transactions.find(t=>t.reference===ref);assert.equal(receipt.status,"pending");assert.equal(s.received,original.received);
   await review(receipt.id);s=await finance.summary(adminCtx,{applicationId});assert.equal(s.received,original.received+100);
   await record(ref);await wait("Request stopped: DUPLICATE_REFERENCE");
   await record(refundRef,"refund",receipt.id);await wait("Pending record saved.");
   s=await finance.summary(adminCtx,{applicationId});const refund=s.transactions.find(t=>t.reference===refundRef);assert.equal(refund.amountPence,-100);await review(refund.id);
   s=await finance.summary(adminCtx,{applicationId});assert.equal(s.received,original.received);assert.equal(s.outstanding,original.outstanding);
   await record("SYN-BROWSER-REJECT-"+i);await wait("Pending record saved.");s=await finance.summary(adminCtx,{applicationId});await review(s.transactions.find(t=>t.reference==="SYN-BROWSER-REJECT-"+i).id,"reject");
   assert.equal((await finance.summary(adminCtx,{applicationId})).received,original.received);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(external,[]);
   await page.locator("#exit").click();assert.equal(await page.locator("#ledger").isVisible(),false);assert.equal(await page.locator(".transaction").count(),0);await page.close();
  }
  console.log("PASS: desktop/mobile financial panel via actual loopback API and demo RTDB, pending/verified receipt, matching refund, duplicate rejection, rejected record, administrator gate and exit clearing.");
 }finally{await browser.close()}
}
