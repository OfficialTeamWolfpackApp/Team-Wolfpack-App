import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","admin-fights.html"),"utf8");
const logic=html.match(/\/\/ WOLFPACK FIGHT LIST START([\s\S]*?)\/\/ WOLFPACK FIGHT LIST END/)?.[1];
const escape=html.match(/function escapeHTML\(value\)\{[\s\S]*?\n\}/)?.[0];
const result=html.match(/function resultClass\(value\)\{[\s\S]*?\n\}/)?.[0];
assert.ok(logic&&escape&&result);new vm.Script(logic+escape+result);
const data={a:{fighterName:"Mrs Wolfie",opponent:"Example A",venue:"Dudley Hall",status:"upcoming",dateTimestamp:200},b:{fighterName:"Mrs Wolfie",opponent:"Example B",status:"completed",result:"WIN",dateTimestamp:100},c:{fighterName:"Mrs Wolfie",opponent:"TBA",status:"postponed",dateTba:true}, "quoted'id":{fighterName:"<Synthetic fighter>",opponent:"Example C",status:"cancelled",dateTimestamp:300}};
const ctx=vm.createContext({document:{getElementById:()=>({addEventListener(){}})},fightList:{addEventListener(){}}});vm.runInContext(logic,ctx);
assert.deepEqual(Array.from(ctx.selectFightEntries(data,"","all","earliest"),x=>x[0]),["b","a","quoted'id","c"]);
assert.deepEqual(Array.from(ctx.selectFightEntries(data,"","all","latest"),x=>x[0]),["quoted'id","a","b","c"]);
assert.equal(ctx.selectFightEntries(data,"wolfie dudley","upcoming","earliest").length,1);
if(process.argv.includes("--static")){console.log("PASS: fight search, status and confirmed-date ordering.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const setup='const fightList=document.querySelector("#fightList");let fightsCache='+JSON.stringify(data)+',fightListReady=false,fightListFailed=false,currentUser=null;const isAdmin=u=>u?.admin===true;window.actions=[];window.editFight=id=>actions.push(["edit",id]);window.deleteFight=id=>actions.push(["delete",id]);window.authorise=()=>{currentUser={admin:true};document.querySelector("#managerContent").style.display="block";fightListReady=true;renderFights()};';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+setup+escape+result+logic+"</script></body>"));
  const manager=page.locator("#managerContent");assert.equal(await manager.isVisible(),false);
  await page.evaluate(()=>window.authorise());
  assert.equal(await page.locator(".fight-item").count(),4);
  assert.match(await page.locator(".fight-item").first().textContent(),/Example B/);
  await page.locator("#fightSort").selectOption("latest");await page.locator("#fightListFilter button[type=submit]").click();
  assert.match(await page.locator(".fight-item").first().textContent(),/<Synthetic fighter>/);
  const edit=page.locator(".fight-item").first().locator('[data-fight-action="edit"]');await edit.click();
  assert.deepEqual(await page.evaluate(()=>window.actions),[["edit","quoted'id"]]);
  await page.locator("#fightSearch").fill("wolfie dudley");await page.locator("#fightFilterStatus").selectOption("upcoming");await page.locator("#fightSearch").press("Enter");
  assert.equal(await page.locator(".fight-item").count(),1);assert.match(await page.locator("#fightFilterResults").textContent(),/1 of 4/);
  await page.locator("#fightSearch").fill("missing");await page.locator("#fightSearch").press("Enter");assert.match(await page.locator("#fightList").textContent(),/NO FIGHTS MATCH/);
  await page.locator("#clearFightFilter").click();assert.equal(await page.locator(".fight-item").count(),4);
  const bounds=await page.locator("#fightListFilter").boundingBox();
  for(const el of await page.locator("#fightListFilter input,#fightListFilter select,#fightListFilter button").all()){const b=await el.boundingBox();assert.ok(b&&b.height>=44&&b.x>=bounds.x-1&&b.x+b.width<=bounds.x+bounds.width+1)}
  assert.equal(await page.locator("button[onclick*='editFight']").count(),0);
  await page.close();
 }
 console.log("PASS: admin fight search, status/date order, TBA last, empty/reset, escaped record IDs, existing action routing, signed-out gate and touch layout at 1280/700/375/320. Synthetic fixtures; no Firebase writes.");
}finally{await browser.close()}
