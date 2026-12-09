// Local browser-only regression test. Every external network request is blocked or fulfilled with a mock.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {createServer} from "node:http";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {once} from "node:events";
import {validateApplication} from "./application-validation.mjs";
const require=createRequire(import.meta.url),{chromium}=require("playwright");
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");
const catalogue=[
 ["sponsorship-packages.html","business","2027-bronze",7500],["sponsorship-packages.html","business","2027-silver",15000],["sponsorship-packages.html","business","2027-fight-kit",30000],["sponsorship-packages.html","business","2027-gold",50000],
 ["supporter-packages.html","personal","2027-pack-member",1000],["supporter-packages.html","personal","2027-loyal-supporter",2500],["supporter-packages.html","personal","2027-super-supporter",5000],["supporter-packages.html","personal","2027-wolfpack-legend",10000],
 ["creator-packages.html","creator","2027-creator-connect",2000],["creator-packages.html","creator","2027-creator-spotlight",5000],["creator-packages.html","creator","2027-creator-partner",10000],["creator-packages.html","creator","2027-media-partner",null],
 ["brand-partner-packages.html","brand","2027-product-partner",5000],["brand-partner-packages.html","brand","2027-service-partner",10000],["brand-partner-packages.html","brand","2027-official-brand-partner",25000],["brand-partner-packages.html","brand","2027-elite-brand-partner",50000]];
const allowed=new Set(["sponsorship-apply.html","admin-sponsorship-enquiries.html",...catalogue.map(x=>x[0])]);
const server=createServer(async(req,res)=>{try{const name=new URL(req.url,"http://localhost").pathname.slice(1);if(!allowed.has(name)){res.writeHead(404);return res.end()};res.setHeader("Content-Type","text/html; charset=utf-8");res.end(await fs.readFile(path.join(root,name)))}catch{res.writeHead(500);res.end()}});
server.listen(0,"127.0.0.1");await once(server,"listening");
const base="http://127.0.0.1:"+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 const mockModules={
  "firebase-app.js":"export const initializeApp=()=>({});",
  "firebase-auth.js":"export const getAuth=()=>window.__fixture.auth; export function onAuthStateChanged(a,cb){window.__fixture.authChanged=cb;queueMicrotask(()=>cb(a.currentUser));}",
  "firebase-database.js":"export const getDatabase=()=>({}); export const ref=(_,p)=>p; export function onValue(p,cb){window.__fixture.reads++;window.__fixture.listener=cb;queueMicrotask(()=>cb({val:()=>window.__fixture.records}));return ()=>{window.__fixture.listener=null}};export async function set(p,v){window.__fixture.writes.push([p,v]);const id=p.split('/')[1];window.__fixture.records[id].status=v;window.__fixture.listener?.({val:()=>window.__fixture.records})};export async function remove(){throw Error('Delete not exercised');}"
 };
 async function setup(viewport,fixture){
  const ctx=await browser.newContext({viewport,acceptDownloads:true,serviceWorkers:"block"});
  await ctx.route("**/*",async route=>{const u=new URL(route.request().url());if(u.origin===base)return route.continue();const name=u.pathname.split("/").pop();if(fixture&&u.origin==="https://www.gstatic.com"&&mockModules[name])return route.fulfill({contentType:"application/javascript",headers:{"Access-Control-Allow-Origin":"*"},body:mockModules[name]});return route.abort()});
  if(fixture)await ctx.addInitScript(f=>{window.__fixture=f},fixture);
  return ctx;
 }
 const adminRecords={};const basePayload={fullName:"Synthetic Applicant",email:"fixture@example.test",location:"Synthetic town",bio:"Synthetic application",businessName:"Synthetic company",businessSector:"Test sector",creatorName:"Synthetic creator",portfolio:"Test platform",displayName:"Synthetic supporter",contributionType:"combined",contactConsent:true};
 for(const [vp,label] of [[{width:1280,height:900},"desktop"],[{width:390,height:844},"mobile"]]){
  const ctx=await setup(vp);const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
  for(const [source,programme,id,pence] of catalogue){
   await page.goto(base+"/"+source);
   await page.locator('a[href="sponsorship-apply.html?package='+id+'"]').click();
   await page.waitForURL("**/sponsorship-apply.html?package="+id);
   await page.waitForFunction(id=>document.getElementById("packageChoice").value===id,id);
   assert.equal(await page.locator("#type").inputValue(),programme);
   assert.equal(await page.locator("#amount").inputValue(),pence===null?"":String(pence/100));
   assert.equal(await page.locator("#submitButton").isDisabled(),true);
   assert.equal(await page.locator("#businessName").isEnabled(),programme==="business"||programme==="brand");
   assert.equal(await page.locator("#businessSector").isEnabled(),programme==="business");
   assert.equal(await page.locator("#creatorName").isEnabled(),programme==="creator");
   assert.equal(await page.locator("#contributionType").isEnabled(),programme==="brand");
   for(const field of ["fullName","email","location","bio","businessName","businessSector","creatorName","portfolio","displayName"]){const el=page.locator("#"+field);if(await el.isEnabled())await el.fill(basePayload[field])}
   if(programme==="brand")await page.locator("#contributionType").selectOption("combined");
   await page.locator("#contactConsent").check();
   const [download]=await Promise.all([page.waitForEvent("download"),page.locator("#downloadEnquiry").click()]);
   const content=await fs.readFile(await download.path(),"utf8");
   assert.ok(content.includes("Package ID: "+id));assert.ok(content.includes("Not submitted. No payment or binding agreement."));assert.ok(content.includes("Proposed amount / value: "+(pence===null?"To be agreed":"£"+(pence/100).toFixed(2))));
   const validated=validateApplication({...basePayload,programme,packageId:id,proposedAmountPence:pence});assert.equal(validated.ok,true,id);
   adminRecords[id]={...validated.record,createdAt:1};
  }
  assert.deepEqual(errors,[],label+" JS errors");
  await ctx.close();console.log("PASS: "+label+" all 16 package links, form selections, conditional inputs, closed gate and enquiry downloads.");
 }
 const adminHtml=await fs.readFile(path.join(root,"admin-sponsorship-enquiries.html"),"utf8");
 const adminUid=adminHtml.match(/const admins=new Set\(\["([^"]+)"/)?.[1];assert.ok(adminUid,"Admin UID source changed");
 const ctx=await setup({width:1280,height:900},{auth:{currentUser:{uid:adminUid}},records:adminRecords,reads:0,writes:[]});
 const page=await ctx.newPage();await page.goto(base+"/admin-sponsorship-enquiries.html");
 await page.waitForFunction(()=>document.getElementById("countTotal").textContent==="16");
 assert.equal(await page.locator(".preview-card").count(),16);
 await page.locator("#programmeFilter").selectOption("brand");
 assert.equal(await page.locator(".preview-card").count(),4);
 await page.locator("#applicationSearch").fill("2027-product-partner");assert.equal(await page.locator(".preview-card").count(),1);
 await page.getByRole("button",{name:"VIEW FULL APPLICATION"}).click();assert.equal(await page.locator(".application-details").isVisible(),true);
 await page.getByRole("button",{name:"PREPARE AGREEMENT DRAFT"}).click();
 assert.equal(await page.locator("#draftProgramme").inputValue(),"brand");assert.equal(await page.locator("#draftPackage").inputValue(),"2027-product-partner");assert.equal(await page.locator("#draftCash").inputValue(),"");
 await page.locator("#draftInKind").fill("50");await page.locator("#draftStart").fill("2027-01-01");await page.locator("#draftEnd").fill("2027-12-31");await page.locator("#draftBenefits").fill("Synthetic benefit");
 assert.equal(await page.locator("#draftPackage").inputValue(),"2027-product-partner","Prepared package must remain selected after filling the draft");
 const invalid=await page.locator("#agreementForm").evaluate(form=>[...form.elements].filter(el=>el.willValidate&&!el.validity.valid).map(el=>({id:el.id,message:el.validationMessage})));
 assert.deepEqual(invalid,[],"Agreement form failed native validation before download");
 const [agreement]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:/DOWNLOAD AGREEMENT DRAFT/}).click()]);
 const agreementText=await fs.readFile(await agreement.path(),"utf8");assert.ok(agreementText.includes("Proposed in-kind value: £50.00"));assert.ok(agreementText.includes("Not signed, not submitted"));
 assert.equal(await page.evaluate(()=>window.__fixture.writes.length),0);
 await page.locator(".preview-card select").selectOption("approved");await page.getByRole("button",{name:"SAVE STATUS"}).click();
 await page.waitForFunction(()=>window.__fixture.writes.length===1);
 assert.deepEqual(await page.evaluate(()=>window.__fixture.writes[0]),["sponsorshipApplications/2027-product-partner/status","approved"]);
 await page.evaluate(()=>{window.__fixture.auth.currentUser=null;window.__fixture.authChanged(null)});
 assert.equal(await page.locator("#agreementPanel").isVisible(),false);assert.equal(await page.locator(".preview-card").count(),0);
 await ctx.close();
 const ordinary=await setup({width:390,height:844},{auth:{currentUser:{uid:"synthetic-member"}},records:adminRecords,reads:0,writes:[]});
 const member=await ordinary.newPage();await member.goto(base+"/admin-sponsorship-enquiries.html");await member.waitForFunction(()=>document.getElementById("adminStatus").textContent.includes("SIGN-IN REQUIRED"));
 assert.equal(await member.locator("#agreementPanel").isVisible(),false);assert.equal(await member.evaluate(()=>window.__fixture.reads),0);
 await ordinary.close();console.log("PASS: synthetic administrator listing, filters, details, private agreement draft, mock approval, sign-out and non-admin gate.");
 console.log("PASS: browser regression complete; no live Firebase requests made.");
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
