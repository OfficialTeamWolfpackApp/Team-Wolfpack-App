import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","admin-tickets.html"),"utf8")).replace(/\r\n?/g,"\n");
const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1].replace(/import\s*\{[\s\S]*?\}\s*from\s*"[^"]+";/g,"");
new vm.Script(script);
const filter=script.slice(script.indexOf("function filterTicketFights("),script.indexOf("function refreshTicketChoices("));
const ctx=vm.createContext({});vm.runInContext(filter,ctx);
const records={z:{fighterName:"Example",dateTimestamp:0},b:{fighterName:"Other",dateTimestamp:20,ticketStatus:"sold-out"},a:{fighterName:"Example",opponent:"Rival",dateTimestamp:10,ticketStatus:"available"}};
assert.deepEqual(Array.from(ctx.filterTicketFights(records,"",""),x=>x[0]),["a","b","z"]);
assert.equal(ctx.filterTicketFights(records,"rival","available").length,1);
assert.equal(ctx.filterTicketFights(records,"","unknown").length,1);
if(process.argv.includes("--static")){console.log("PASS: ticket manager syntax and filter logic.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const mock='const initializeApp=()=>({}),getAuth=()=>({}),getDatabase=()=>({}),ref=(db,path)=>path;window.reads=[];window.writes=[];const onValue=(path,cb,err)=>{reads.push({path,cb,err});return ()=>{window.detached=true}};const onAuthStateChanged=(a,cb)=>window.authChange=cb;const update=async(path,value)=>writes.push({path,value});';
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script type="module">[\s\S]*?<\/script>/,()=>"<script>"+mock+script+"</script>"));
  assert.equal(await page.locator("#managerContent").isVisible(),false);assert.equal(await page.evaluate(()=>reads.length),0);
  await page.evaluate(()=>authChange({uid:"not-admin"}));assert.equal(await page.evaluate(()=>reads.length),0);
  await page.evaluate(()=>authChange({uid:Object.keys(ADMINS)[0]}));
  await page.evaluate(data=>reads[0].cb({val:()=>data}),records);
  assert.match(await page.locator("#fightCount").textContent(),/3 of 3/);
  await page.locator("#fightSearch").fill("rival");assert.match(await page.locator("#fightCount").textContent(),/1 of 3/);
  await page.locator("#fightSelect").selectOption("a");await page.locator("#ticketUrl").fill("https://user:pass@fixture.invalid");
  await page.locator("#saveButton").click();assert.equal(await page.evaluate(()=>writes.length),0);
  await page.locator("#ticketUrl").fill("https://fixture.invalid/tickets");await page.locator("#ticketPrice").fill("25");await page.locator("#saveButton").click();
  await page.waitForFunction(()=>writes.length===1);assert.equal(await page.evaluate(()=>writes[0].path),"fights/a");
  await page.locator("#availabilityFilter").selectOption("sold-out");assert.equal(await page.locator("#saveButton").isDisabled(),true);
  for(const id of ["fightSearch","availabilityFilter","fightSelect"]){const b=await page.locator("#"+id).boundingBox();assert.ok(b&&b.height>=44&&b.x+b.width<=width+1)}
  await page.evaluate(()=>authChange(null));await page.evaluate(data=>reads[0].cb({val:()=>data}),records);
  assert.equal(await page.locator("#managerContent").isVisible(),false);assert.equal(await page.locator("#ticketUrl").inputValue(),"");assert.equal(await page.evaluate(()=>detached),true);
  await page.close();
 }
 console.log("PASS: ticket manager search, availability filter, exact RTDB record routing, unsafe-link denial, sign-out clearing, stale callback protection and mobile controls at 1280/700/375/320. Mock SDK; no Firebase writes.");
}finally{await browser.close()}
