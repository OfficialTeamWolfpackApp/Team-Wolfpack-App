import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
export async function exerciseMultiTerm({base,rootId}){
 const {chromium}=require("playwright"),browser=await chromium.launch({headless:true});
 try{
  for(const [i,viewport] of [{width:1280,height:800},{width:375,height:820}].entries()){
   const page=await browser.newPage({viewport}),external=[];
   page.on("request",r=>{if(!r.url().startsWith(base+"/"))external.push(r.url())});
   const wait=msg=>page.getByText(msg,{exact:true}).waitFor();
   await page.goto(base+"/multi-term-preview.html");await page.locator("#enter").click();await wait("Choose a partnership.");await page.locator("#application").selectOption(rootId);await wait("Term history refreshed.");
   if(i===0){assert.equal(await page.locator(".transaction").count(),2);await page.locator("#signature").fill("SYN-2029-SIGN");await page.locator("#reason").fill("Synthetic future signed term");await page.locator("#confirm").check();await page.locator("#activate button").click();await wait("Separate signed term recorded.")}
   assert.equal(await page.locator(".transaction").count(),3);assert.equal(await page.locator("#activate").isVisible(),false);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(external,[]);
   await page.locator("#exit").click();assert.equal(await page.locator(".transaction").count(),0);await page.close();
  }
  console.log("PASS: desktop/mobile annual term history and signed renewal recording through actual isolated API, exit clearing and no external requests.");
 }finally{await browser.close()}
}
