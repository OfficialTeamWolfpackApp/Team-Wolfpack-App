import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
export async function exerciseSupporterHistory({base,rootId}){
 const {chromium}=require("playwright"),browser=await chromium.launch({headless:true});
 try{
  for(const viewport of [{width:1280,height:800},{width:375,height:820}]){
   const page=await browser.newPage({viewport}),external=[];
   page.on("request",r=>{if(!r.url().startsWith(base+"/"))external.push(r.url())});
   await page.goto(base+"/supporter-history-preview.html");await page.locator("#enter").click();await page.locator(".record").waitFor();
   await page.locator(".record").first().click();await page.locator(".term").first().waitFor();
   assert.match(await page.locator("#selected").innerText(),new RegExp(rootId));assert.equal(await page.locator(".term").count(),3);
   assert.match(await page.locator(".term").nth(0).innerText(),/2027-01-01 to 2027-12-31/);
   assert.match(await page.locator(".term").nth(1).innerText(),/Term: current/);assert.match(await page.locator(".term").nth(1).locator(".term-badge").innerText(),/^Eligible package badge:/);
   assert.match(await page.locator(".term").nth(2).innerText(),/Term: upcoming/);
   await page.locator("#exit").click();assert.equal(await page.locator(".term").count(),0);
   await page.locator("#account").selectOption("synthetic-owner-1");await page.locator("#enter").click();await page.locator(".record").waitFor();await page.locator(".record").first().click();await page.locator(".term").first().waitFor();assert.equal(await page.locator(".term").count(),1);assert.equal((await page.locator("#selected").innerText()).includes(rootId),false);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(external,[]);
   await page.locator("#exit").click();assert.equal(await page.locator("#details").innerText(),"");await page.close();
  }
  console.log("PASS: desktop/mobile connected supporter history, three annual terms, current package badge, account switching and sign-out clearing.");
 }finally{await browser.close()}
}
