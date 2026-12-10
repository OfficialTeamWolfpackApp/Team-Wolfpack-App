import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","admin-supporters.html"),"utf8");
const start=html.indexOf("const status=document.getElementById"),end=html.indexOf("</script>",start);
const logic=html.slice(start,end);assert.ok(logic.includes("function selectSupporters"));new vm.Script(logic);
if(process.argv.includes("--static")){console.log("PASS: supporter management syntax.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const setup=`const auth={currentUser:null},db={},admins=new Set(["admin"]),callbacks=[],writes=[];let authCallback;
const onAuthStateChanged=(_,fn)=>authCallback=fn,ref=(_,p)=>p,onValue=(p,ok,err)=>{callbacks.push({ok,err});return()=>{}},update=async(p,v)=>writes.push({p,v});
window.switchUser=uid=>{auth.currentUser=uid?{uid}:null;authCallback(auth.currentUser)};
window.seed=(data,index=callbacks.length-1)=>callbacks[index].ok({val:()=>data});window.fail=()=>callbacks.at(-1).err({code:"permission_denied"});window.writes=writes;`;
const rows={alpha:{name:"Alex",email:"alex@example.invalid",emailVerified:true,registeredAt:10,accountStatus:"active",uid:"wrong"},beta:{name:"Blair",email:"blair@example.invalid",emailVerified:false,registeredAt:20},gamma:{name:"Casey",email:"casey@example.invalid",emailVerified:true,registeredAt:30}};
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+setup+logic+"</script></body>"));
  const content=page.locator("#content"),cards=page.locator("#list .card");
  await page.evaluate(()=>window.switchUser("nonadmin"));assert.equal(await content.isVisible(),false);
  await page.evaluate(data=>{window.switchUser("admin");window.seed(data)},rows);
  assert.equal(await cards.count(),3);assert.equal(await page.locator("#verified").textContent(),"2");
  assert.equal(await cards.first().locator("h2").textContent(),"Casey");
  await page.locator("#verificationFilter").selectOption("unverified");assert.equal(await cards.count(),1);assert.match(await cards.first().textContent(),/Blair/);
  await page.locator("#clearSupporterFilter").click();await page.locator("#supporterSort").selectOption("name");
  assert.equal(await cards.first().locator("h2").textContent(),"Alex");
  assert.match(await cards.first().textContent(),/User ID: alpha/);
  await page.locator("#search").fill("alex@example");assert.equal(await cards.count(),1);
  await cards.first().locator(".edit").click();await cards.first().getByRole("textbox",{name:"Supporter display name"}).fill("Alex Updated");await cards.first().getByRole("button",{name:"SAVE NAME"}).click();
  await page.waitForFunction(()=>window.writes.length===1);assert.equal(await page.evaluate(()=>window.writes[0].p),"supporterProfiles/alpha");
  await page.evaluate(()=>window.switchUser(null));assert.equal(await content.isVisible(),false);assert.equal(await cards.count(),0);
  await page.evaluate(data=>window.seed(data,0),rows);assert.equal(await cards.count(),0);
  await page.evaluate(()=>{window.switchUser("admin");window.fail()});assert.match(await page.locator("#supporterResults").textContent(),/unavailable/);
  await page.evaluate(data=>window.seed(data),rows);
  const bounds=await page.locator(".supporter-filter").boundingBox();
  for(const el of await page.locator(".supporter-filter input,.supporter-filter select,.supporter-filter button").all()){const b=await el.boundingBox();assert.ok(b&&b.height>=44&&b.x>=bounds.x-1&&b.x+b.width<=bounds.x+bounds.width+1)}
  await page.close();
 }
 console.log("PASS: supporter search, verification filters, sorting, exact record ID, simulated name edit, non-admin denial, sign-out and stale callback clearing, error state and touch layout at 1280/700/375/320. No Firebase writes.");
}finally{await browser.close()}
