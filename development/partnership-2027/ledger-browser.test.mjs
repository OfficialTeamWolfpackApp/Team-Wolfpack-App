// Local browser regression; no real authentication, database, payment or communications.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {createServer} from "node:http";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {once} from "node:events";
import {validateLedger,summary} from "./ledger.mjs";
const {chromium}=createRequire(import.meta.url)("playwright");
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");
const html=await fs.readFile(path.join(root,"admin-partnership-ledger.html"),"utf8");
const adminUid=html.match(/const admins=new Set\(\["([^"]+)"/)?.[1];assert.ok(adminUid);
const files=new Map([["/admin-partnership-ledger.html",[html,"text/html; charset=utf-8"]],["/development/partnership-2027/ledger.mjs",[await fs.readFile(path.join(root,"development/partnership-2027/ledger.mjs"),"utf8"),"application/javascript"]]]);
const server=createServer((req,res)=>{const file=files.get(new URL(req.url,"http://localhost").pathname);if(!file){res.writeHead(404);return res.end()}res.setHeader("Content-Type",file[1]);res.end(file[0])});
server.listen(0,"127.0.0.1");await once(server,"listening");const base="http://127.0.0.1:"+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
 async function setup(uid){
  const ctx=await browser.newContext({viewport:{width:1280,height:900},acceptDownloads:true,serviceWorkers:"block"});
  await ctx.route("**/*",async route=>{const u=new URL(route.request().url());if(u.origin===base)return route.continue();const stub=u.origin==="https://www.gstatic.com"&&({"firebase-app.js":"export const initializeApp=()=>({});","firebase-auth.js":"export const getAuth=()=>window.__fixture.auth;export function onAuthStateChanged(a,cb){window.__fixture.authChanged=cb;queueMicrotask(()=>cb(a.currentUser));}"}[u.pathname.split("/").pop()]);if(stub)return route.fulfill({contentType:"application/javascript",headers:{"Access-Control-Allow-Origin":"*"},body:stub});return route.abort()});
  await ctx.addInitScript(uid=>{window.__fixture={auth:{currentUser:uid?{uid}:null}}},uid);
  const page=await ctx.newPage();await page.clock.setFixedTime(new Date("2027-03-01T12:00:00Z"));
  await page.goto(base+"/admin-partnership-ledger.html");return {ctx,page};
 }
 const {ctx,page}=await setup(adminUid);
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.waitForFunction(()=>!document.getElementById("workspace").hidden);
 const fill=async(id,v)=>page.locator("#"+id).fill(String(v));
 const select=async(id,v)=>page.locator("#"+id).selectOption(v);
 const row=id=>page.locator("#agreementRows tr").filter({hasText:id+" —"});
 const stat=async label=>page.locator("#stats .stat").filter({has:page.locator("small",{hasText:new RegExp("^"+label+"$")})}).locator("strong").innerText();
 async function addAgreement({id,name,programme,packageId,cash,kind,start,end,status="signed"}){
  await fill("aId",id);await fill("aName",name);await select("aProgramme",programme);await select("aPackage",packageId);await fill("aCash",cash);await fill("aInKind",kind);await fill("aStart",start);await fill("aEnd",end);await select("aStatus",status);await select("aRenew","not_contacted");
  await page.getByRole("button",{name:"Save agreement locally"}).click();
  assert.equal(await row(id).count(),1);
 }
 await addAgreement({id:"SYN-001",name:"Synthetic sponsor",programme:"business",packageId:"2027-bronze",cash:75,kind:0,start:"2027-01-01",end:"2027-03-20"});
 await addAgreement({id:"SYN-002",name:"Synthetic brand",programme:"brand",packageId:"2027-product-partner",cash:0,kind:50,start:"2027-01-01",end:"2027-12-31"});
 await addAgreement({id:"SYN-003",name:"Synthetic expired supporter",programme:"personal",packageId:"2027-loyal-supporter",cash:25,kind:0,start:"2026-01-01",end:"2027-02-27"});
 await addAgreement({id:"SYN-004",name:"Synthetic draft",programme:"creator",packageId:"2027-creator-connect",cash:20,kind:0,start:"2027-03-01",end:"2027-12-31",status:"draft"});
 assert.equal(await stat("Signed agreements"),"3");assert.equal(await stat("Cash agreed"),"£100.00");assert.equal(await stat("In-kind agreed"),"£50.00");assert.equal(await stat("Renewal due"),"1");assert.equal(await stat("Expired"),"1");
 async function transact(id,amount,status,ref="ref-"+id){
  await select("pAgreement","SYN-001");await fill("pId",id);await fill("pRef",ref);await fill("pDate","2027-02-01");await fill("pAmount",amount);await select("pStatus",status);await page.getByRole("button",{name:"Save transaction locally"}).click();
 }
 await transact("TX-001",40,"verified");await transact("TX-002",20,"pending");await transact("TX-003",-5,"verified");
 assert.equal(await page.locator("#paymentRows tr").count(),3);
 assert.equal(await stat("Verified receipts"),"£35.00");assert.equal(await stat("Outstanding"),"£65.00");assert.equal(await stat("Pending transactions"),"1");assert.match(await row("SYN-001").innerText(),/Part paid/);assert.match(await row("SYN-002").innerText(),/No cash due/);
 await transact("TX-004",10,"verified","ref-TX-001");assert.equal(await page.locator("#paymentRows tr").count(),3);assert.match(await page.locator("#message").innerText(),/Duplicate payment reference/);
 await select("renewalFilter","Due within 30 days");assert.equal(await page.locator("#agreementRows tr").count(),1);assert.match(await page.locator("#agreementRows").innerText(),/SYN-001/);
 const [renewal]=await Promise.all([page.waitForEvent("download"),row("SYN-001").getByRole("button",{name:"Renewal draft"}).click()]);const renewalText=await fs.readFile(await renewal.path(),"utf8");assert.match(renewalText,/Private draft — not sent/);assert.match(renewalText,/Nothing renews automatically/);
 await select("renewalFilter","Expired");assert.equal(await page.locator("#agreementRows tr").count(),1);assert.match(await page.locator("#agreementRows").innerText(),/SYN-003/);
 await select("renewalFilter","all");
 const [backup]=await Promise.all([page.waitForEvent("download"),page.locator("#exportLedger").click()]);
 const raw=JSON.parse(await fs.readFile(await backup.path(),"utf8")),saved=validateLedger(raw);
 assert.equal(saved.agreements.length,4);assert.equal(saved.transactions.length,3);assert.equal(summary(saved,"2027-03-01").cashReceived,3500);
 // Sign-out clears local records and hides the workspace; sign back in to test backup recovery.
 await page.evaluate(()=>{window.__fixture.auth.currentUser=null;window.__fixture.authChanged(null)});assert.equal(await page.locator("#workspace").isVisible(),false);assert.equal(await page.locator("#agreementRows tr").count(),0);
 await page.evaluate(uid=>{window.__fixture.auth.currentUser={uid};window.__fixture.authChanged({uid})},adminUid);
 await page.waitForFunction(()=>!document.getElementById("workspace").hidden);assert.equal(await stat("Signed agreements"),"0");
 await page.locator("#ledgerFile").setInputFiles({name:"synthetic-ledger.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(raw))});
 await page.waitForFunction(()=>document.getElementById("message").textContent.includes("Private ledger loaded"));
 assert.equal(await stat("Signed agreements"),"3");assert.equal(await stat("Verified receipts"),"£35.00");assert.equal(await page.locator("#paymentRows tr").count(),3);
 await page.locator("#ledgerFile").setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({...raw,transactions:[...raw.transactions,raw.transactions[0]]}))});
 await page.waitForFunction(()=>document.getElementById("message").textContent.includes("Unable to load ledger"));
 assert.equal(await page.locator("#paymentRows tr").count(),3);
 // Replacement requires confirmation, cancelling must preserve records.
 page.once("dialog",dialog=>dialog.dismiss());
 await page.locator("#ledgerFile").setInputFiles({name:"empty.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({schemaVersion:1,agreements:[],transactions:[]}))});
 await page.waitForFunction(()=>document.getElementById("ledgerFile").value==="");
 assert.equal(await stat("Signed agreements"),"3");assert.deepEqual(errors,[]);
 await ctx.close();
 const ordinary=await setup("synthetic-member");await ordinary.page.waitForFunction(()=>document.getElementById("authStatus").textContent.includes("sign-in required"));
 assert.equal(await ordinary.page.locator("#workspace").isVisible(),false);await ordinary.ctx.close();
 console.log("PASS: signed/draft agreements, cash/in-kind separation, receipts, refunds, pending items, duplicate prevention and outstanding balances.");
 console.log("PASS: UK renewal dates, renewal draft, private export/import, invalid backup rejection, cancellation and sign-out/non-admin protections.");
 console.log("PASS: local ledger browser workflow; no actual money, database writes or messages.");
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
