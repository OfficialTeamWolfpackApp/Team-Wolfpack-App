import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","admin-updates.html"),"utf8");
const logic=html.match(/\/\/ WOLFPACK ADMIN UPDATE LIST START([\s\S]*?)\/\/ WOLFPACK ADMIN UPDATE LIST END/)?.[1];
const helpers=html.slice(html.indexOf("function clamp("),html.indexOf("function setToday()"))+html.match(/function escapeHTML\(value\)\{[\s\S]*?\n\}/)?.[0];
assert.ok(logic&&helpers);new vm.Script(helpers+logic);
const data={one:{title:"Fight at Dudley",type:"fight",timestamp:10,published:true},two:{title:"<News>",type:"news",timestamp:20},draft:{title:"Unpublished draft",published:false,type:"announcement",timestamp:30}};
const ctx=vm.createContext({document:{getElementById:()=>({addEventListener(){}})}});vm.runInContext(helpers+logic,ctx);
assert.equal(ctx.selectAdminUpdates(data,"","all","published").length,2);
assert.equal(ctx.selectAdminUpdates(data,"","all","unpublished").length,1);
assert.equal(ctx.selectAdminUpdates(data,"dudley","fight","published").length,1);
if(process.argv.includes("--static")){console.log("PASS: announcement selection and publication filtering.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const setup='const updateList=document.querySelector("#updateList");let updates='+JSON.stringify(data)+',adminUpdatesReady=true,adminUpdatesFailed=false;';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+setup+helpers+logic+"\nrenderUpdates();</script></body>"));
  const manager=page.locator("#manager");assert.equal(await manager.isVisible(),false);
  await manager.evaluate(e=>e.classList.add("show"));
  const cards=page.locator("#updateList .update-card");
  assert.equal(await cards.count(),2);assert.equal(await cards.first().locator(".update-title").textContent().then(s=>s.trim()),"<News>");
  assert.equal(await page.locator(".admin-public-update-link").count(),2);
  await page.locator("#adminUpdatePublication").selectOption("unpublished");await page.locator("#adminUpdateFilter button[type=submit]").click();
  assert.equal(await cards.count(),1);assert.match(await cards.first().textContent(),/READ ONLY/);
  assert.equal(await cards.locator("[data-edit],[data-delete],.admin-public-update-link").count(),0);
  await page.locator("#clearAdminUpdateFilter").click();
  await page.locator("#adminUpdateSearch").fill("dudley");await page.locator("#adminUpdateType").selectOption("fight");await page.locator("#adminUpdateSearch").press("Enter");
  assert.equal(await cards.count(),1);assert.equal(await cards.locator(".admin-public-update-link").getAttribute("href"),"updates.html?update=one");
  await page.locator("#adminUpdateSearch").fill("missing");await page.locator("#adminUpdateSearch").press("Enter");assert.match(await page.locator("#updateList").textContent(),/NO ANNOUNCEMENTS MATCH/);
  await page.locator("#clearAdminUpdateFilter").click();assert.equal(await cards.count(),2);
  const bounds=await page.locator("#adminUpdateFilter").boundingBox();
  for(const el of await page.locator("#adminUpdateFilter input,#adminUpdateFilter select,#adminUpdateFilter button").all()){const b=await el.boundingBox();assert.ok(b&&b.height>=44&&b.x>=bounds.x-1&&b.x+b.width<=bounds.x+bounds.width+1)}
  await page.close();
 }
 console.log("PASS: admin announcement search, category/publication filters, read-only unpublished records, published-only public links, escaped text, reset and signed-out gate at 1280/700/375/320. Synthetic fixtures; no Firebase writes.");
}finally{await browser.close()}
