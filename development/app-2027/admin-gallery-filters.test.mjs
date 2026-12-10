import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","admin-gallery.html"),"utf8");
const start=html.indexOf("function categoryLabel(value)"),end=html.indexOf("async function runBulkAction",start);
const logic=html.slice(start,end);const escape=html.match(/function escapeHTML\(value\)\s*\{[\s\S]*?\n\}/)?.[0];
const filter=html.match(/\/\/ WOLFPACK ADMIN GALLERY FILTER START([\s\S]*?)\/\/ WOLFPACK ADMIN GALLERY FILTER END/)?.[1];
assert.ok(logic&&escape&&filter);new vm.Script(logic+escape);assert.match(html,/hiddenGallerySelections\(\).length > 0/);
const records=[{id:"one",data:{category:"team-wolfie",event:"Dudley Hall",caption:"Mrs Wolfie",date:"2027-02-27",published:true}},{id:"two",data:{category:"fight-night",event:"Archive",date:"2026-01-01",published:false,featured:true}},{id:"three",data:{category:"team",caption:"<Test>",published:true}}];
const ctx=vm.createContext({categoryLabel:v=>v});vm.runInContext(filter,ctx);
assert.equal(ctx.selectGalleryRecords(records,"dudley wolfie","all","published","recent").length,1);
assert.deepEqual(Array.from(ctx.selectGalleryRecords(records,"","all","all","event-oldest"),x=>x.id),["two","one","three"]);
if(process.argv.includes("--static")){console.log("PASS: gallery search, event date ordering and bulk safeguard syntax.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const setup='const ids=["recentSearch","recentCategoryFilter","recentStatusFilter","recentResultCount","recentUploads","bulkCount","bulkToolbar","bulkClear","selectAllVisible","clearAllVisible"];'+idsDeclaration()+'let recentGalleryItems='+JSON.stringify(records)+',selectedGalleryIds=new Set(),bulkActionInProgress=false;';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+setup+escape+logic+"\nrenderRecentUploads();</script></body>"));
  const cards=page.locator(".recent-item"),bulk=page.locator("#bulkToolbar");
  assert.equal(await cards.count(),3);
  await page.locator("#selectAllVisible").click();assert.match(await page.locator("#bulkCount").textContent(),/3 PHOTOS SELECTED/);
  await page.locator("#recentStatusFilter").selectOption("published");assert.equal(await cards.count(),2);
  assert.match(await page.locator("#bulkCount").textContent(),/1 OUTSIDE CURRENT FILTER/);
  for(const b of await bulk.locator("[data-bulk-action]").all())assert.ok(await b.isDisabled());
  await page.locator("#clearHiddenSelection").click();assert.match(await page.locator("#bulkCount").textContent(),/2 PHOTOS SELECTED/);
  for(const b of await bulk.locator("[data-bulk-action]").all())assert.ok(await b.isEnabled());
  await page.locator("#clearRecentFilters").click();await page.locator("#recentSort").selectOption("event-oldest");assert.match(await cards.first().textContent(),/Archive/);
  await page.locator("#recentSearch").fill("dudley wolfie");assert.equal(await cards.count(),1);
  assert.match(await page.locator("#recentResultCount").textContent(),/1 OF 3 LOADED PHOTOS/);
  await page.close();
 }
 console.log("PASS: loaded gallery search, status/date sorting, selected-outside-filter warning, bulk actions disabled until cleared and responsive controls at 1280/700/375/320. Synthetic records; no Firebase writes.");
}finally{await browser.close()}
function idsDeclaration(){return ["recentSearch","recentCategoryFilter","recentStatusFilter","recentResultCount","recentUploads","bulkCount","bulkToolbar","bulkClear","selectAllVisible","clearAllVisible"].map(id=>"const "+id+"=document.getElementById("+JSON.stringify(id)+");").join("")}
