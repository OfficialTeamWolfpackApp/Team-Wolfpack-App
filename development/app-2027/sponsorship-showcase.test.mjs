import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","sponsors.html"),"utf8")).replace(/\r\n?/g,"\n");
const create=html.slice(html.indexOf("function createPublicSponsorCard("),html.indexOf("// WOLFPACK SPONSOR SHOWCASE START"));
const logic=html.match(/\/\/ WOLFPACK SPONSOR SHOWCASE START([\s\S]*?)\/\/ WOLFPACK SPONSOR SHOWCASE END/)?.[1];assert.ok(create&&logic);new vm.Script(create+logic);
if(process.argv.includes("--static")){console.log("PASS: sponsor directory rendering syntax.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const mock='const sponsorsRef="fixture";const onValue=(ref,cb,err)=>{window.seed=data=>cb({exists:()=>!!data,val:()=>data});window.fail=err};';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+mock+create+logic+"</script></body>"));
  const main=page.locator("#teamWolfieSponsorGrid"),supporters=page.locator("#teamWolfieSupporterGrid");
  await page.evaluate(()=>seed({a:{name:"<Test Sponsor>",team:"wolfie",category:"main",website:"https://fixture.invalid",facebook:"https://user:pass@fixture.invalid"},b:{name:"Supporter Test",team:"wolfie",category:"supporter",description:"Example description"},c:{name:"Other Team",team:"sloan",category:"main"},d:null}));
  assert.equal(await main.locator(".sponsor-card").count(),1);assert.equal(await supporters.locator(".sponsor-card").count(),1);
  assert.match(await main.textContent(),/<Test Sponsor>/);assert.equal(await main.locator("a").count(),1);assert.equal(await main.locator("a").getAttribute("rel"),"noopener noreferrer");
  assert.match(await page.locator("#showcaseCount").textContent(),/2 of 2/);
  await page.locator("#showcaseSearch").fill("example description");assert.match(await page.locator("#showcaseCount").textContent(),/1 of 2/);assert.equal(await main.locator(".sponsor-card:visible").count(),0);
  await page.locator("#showcaseClear").click();assert.equal(await main.locator(".sponsor-card:visible").count(),1);
  await page.evaluate(()=>seed({b:{name:"Supporter Test",team:"wolfie",category:"supporter"}}));assert.equal(await main.locator(".sponsor-card").count(),0);assert.equal(await supporters.locator(".sponsor-card").count(),1);
  await page.evaluate(()=>fail(new Error("fixture")));assert.match(await page.locator("#showcaseConnection").textContent(),/may be outdated/);
  await page.evaluate(()=>seed(null));assert.equal(await supporters.locator(".sponsor-card").count(),0);assert.match(await page.locator("#showcaseCount").textContent(),/0 of 0/);
  for(const id of ["showcaseSearch","showcaseClear"]){const b=await page.locator("#"+id).boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1)}
  await page.close();
 }
 console.log("PASS: live sponsor/supporter separation, supporter-only and empty snapshots, safe links, search, stale-directory warning and mobile controls at 1280/700/375/320. Mock SDK; no Firebase.");
}finally{await browser.close()}
