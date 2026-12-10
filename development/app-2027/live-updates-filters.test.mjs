import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","updates.html"),"utf8");
const basic=html.slice(html.indexOf("function safeText(value)"),html.indexOf("// WOLFPACK FEED FILTER START"));
const render=html.match(/\/\/ WOLFPACK FEED FILTER START([\s\S]*?)\/\/ WOLFPACK FEED FILTER END/)?.[1];
const controls=html.match(/\/\/ WOLFPACK FEED CONTROLS START([\s\S]*?)\/\/ WOLFPACK FEED CONTROLS END/)?.[1];
assert.ok(basic&&render&&controls);new vm.Script(basic+render+controls);
const data={a:{title:"Pack news",message:"Welcome",date:"2027-01-01"},b:{title:"Mrs Wolfie fight",type:" FIGHT ",fighter:"Mrs Wolfie",venue:"Dudley Hall",date:"2027-02-27"},c:{title:"Result",type:"result",date:"2027-03-01"},d:{title:"Private draft",published:false,date:"2027-12-01"},e:{title:"<b>Announcement</b>",type:"announcement",date:"invalid"},f:null};
const ctx=vm.createContext({});vm.runInContext(basic+render,ctx);
const records=ctx.prepareUpdates(data);
assert.equal(records.length,4);assert.equal(records[0].id,"c");assert.equal(records.at(-1).id,"e");
assert.equal(ctx.filterUpdates(records,"news","pack").length,1);
assert.equal(ctx.filterUpdates(records,"fight","wolfie dudley").length,1);
assert.equal(ctx.filterUpdates(records,"result","wolfie").length,0);
if(process.argv.includes("--static")){console.log("PASS: feed preparation, published filtering, category normalization, sorting and search.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const script='const updatesFeed=document.querySelector("#updatesFeed");let allUpdates=[],currentFilter="all",currentSearch="",feedReady=false,feedFailed=false;function clearCommunityListeners(){}function attachCommunity(){}\n'+basic+render+controls+'\nwindow.seed=()=>{allUpdates=prepareUpdates('+JSON.stringify(data)+');feedReady=true;renderUpdates()};';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+script+"</script></body>"));
  await page.locator('[data-filter="news"]').click();
  assert.match(await page.locator("#updatesFeed").textContent(),/Loading/);
  await page.evaluate(()=>window.seed());
  assert.equal(await page.locator(".update-card").count(),1);
  await page.locator('[data-filter="all"]').click();assert.equal(await page.locator(".update-card").count(),4);
  assert.equal(await page.locator(".update-title").first().textContent(),"Result");
  assert.doesNotMatch(await page.locator("#updatesFeed").innerText(),/Private draft/);
  assert.equal(await page.locator(".update-title").last().textContent(),"<b>Announcement</b>");
  await page.locator("#updateSearch").fill("Wolfie Dudley");await page.locator("#updateSearch").press("Enter");
  assert.equal(await page.locator(".update-card").count(),1);
  assert.equal(await page.locator("#updateResults").textContent(),"1 of 4 updates shown");
  await page.locator('[data-filter="result"]').click();assert.match(await page.locator("#updatesFeed").textContent(),/No updates match/);
  await page.locator("#clearUpdateSearch").click();assert.equal(await page.locator(".update-card").count(),1);
  assert.equal(await page.locator('[data-filter="result"]').getAttribute("aria-pressed"),"true");
  const bounds=await page.locator(".filters").boundingBox();
  for(const btn of await page.locator(".filter-button").all()){const b=await btn.boundingBox();assert.ok(b&&b.height>=44&&b.x>=bounds.x-1&&b.x+b.width<=bounds.x+bounds.width+1)}
  await page.close();
 }
 console.log("PASS: Live Updates search, categories, latest-first ordering, draft exclusion, escaped titles, loading/empty states, result count and mobile touch targets at 1280/700/375/320. Synthetic data; no Firebase.");
}finally{await browser.close()}
