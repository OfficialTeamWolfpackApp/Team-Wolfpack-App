import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","supporter-account.html"),"utf8");
const script=html.match(/\/\/ WOLFPACK PROFILE TABS START([\s\S]*?)\/\/ WOLFPACK PROFILE TABS END/)?.[1];
assert.ok(script);new vm.Script(script);
const names=["profile","activity","settings"];
for(const n of names){
 assert.ok(html.includes('id="profileTab-'+n+'" role="tab" aria-controls="profilePane-'+n+'"'));
 assert.ok(html.includes('id="profilePane-'+n+'" role="tabpanel" aria-labelledby="profileTab-'+n+'"'));
}
if(process.argv.includes("--static")){console.log("PASS: tab syntax and accessibility relationships.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+script+"</script></body>"));
  assert.equal(await page.locator("#profilePanel").isVisible(),false);
  await page.evaluate(()=>{
   document.querySelector("#authPanel").classList.add("hidden");
   document.querySelector("#profilePanel").classList.remove("hidden");
   document.querySelector("#myDashboard").classList.remove("hidden");
  });
  const tabs=page.getByRole("tab");
  const check=async(name,focused=false)=>{
   assert.equal(await tabs.count(),3);
   for(const n of names){
    const t=page.locator("#profileTab-"+n),p=page.locator("#profilePane-"+n),selected=n===name;
    assert.equal(await t.getAttribute("aria-selected"),String(selected));
    assert.equal(await t.evaluate(e=>e.tabIndex),selected?0:-1);
    assert.equal(await p.isVisible(),selected);
    if(selected&&focused)assert.equal(await t.evaluate(e=>document.activeElement===e),true);
   }
  };
  await check("profile");
  await tabs.nth(0).focus();await page.keyboard.press("ArrowRight");await check("activity",true);
  await page.keyboard.press("ArrowRight");await check("settings",true);
  await page.keyboard.press("ArrowRight");await check("profile",true);
  await page.keyboard.press("ArrowLeft");await check("settings",true);
  await page.keyboard.press("Home");await check("profile",true);
  await page.keyboard.press("End");await check("settings",true);
  await tabs.nth(1).click();await check("activity",true);
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(()=>document.activeElement?.closest("[role=tabpanel]")?.id),"profilePane-activity");
  const nav=await page.getByRole("tablist").boundingBox();
  for(const t of await tabs.all()){
   const b=await t.boundingBox();assert.ok(b&&b.width>=44&&b.height>=44);
   assert.ok(b.x>=nav.x-1&&b.x+b.width<=nav.x+nav.width+1);
  }
  await page.close();
 }
 console.log("PASS: supporter profile tabs, keyboard wrap/Home/End, single selected pane, focus, touch sizes and signed-out gate at 1280/700/375/320. Synthetic fixture; no Firebase or account actions.");
}finally{await browser.close()}
