import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url),{chromium}=require("playwright");
const dir=resolve(process.argv[2]||"."),home=(await readFile(resolve(dir,"home.html"),"utf8")).replace(/\r\n?/g,"\n"),css=await readFile(resolve(dir,"wolfpack-home-countdown.css"),"utf8");
const start=home.search(/<section\s+id="nextFightCard"/),countdown=home.indexOf('id="wolfpackCountdown"',start),end=home.indexOf("</section>",countdown)+10;
assert.ok(start>=0&&countdown>start&&end>countdown);
const style=[...home.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).join("\n");
const fixture=home.slice(start,end).replace('style="display:none;"','').replace(/(<section[^>]*id="wolfpackCountdown"[^>]*?)\s+hidden(?=[ >])/,'$1').replace(/(<strong id="nextFightOpponent">)[\s\S]*?(<\/strong>)/,'$1SYNTHETIC LONG OPPONENT NAME$2').replace(/(<p id="wolfpackCountdownFight"[^>]*>)[\s\S]*?(<\/p>)/,'$1MRS WOLFIE VS SYNTHETIC LONG OPPONENT NAME$2');
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,430,375,320]){
  const page=await browser.newPage({viewport:{width,height:900},javaScriptEnabled:false});
  await page.route("**/*",r=>r.abort());
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+style+'\n'+css+'</style><main style="width:calc(100% - 24px);max-width:1100px;margin:auto">'+fixture+'</main>');
  const card=page.locator("#nextFightCard"),left=page.locator("#nextFightLeft"),right=page.locator("#nextFightRight"),centre=page.locator(".wolfpack-fight-centre"),units=page.locator(".wolfpack-countdown-units");
  assert.equal(await card.isVisible(),true);assert.equal(await units.isVisible(),true);
  const [a,b,m,g]=await Promise.all([left.boundingBox(),right.boundingBox(),centre.boundingBox(),units.boundingBox()]);
  assert.ok(a&&b&&m&&g);assert.ok(Math.abs(a.width-b.width)<2,width+" equal fighter widths");
  if(width<=700){assert.ok(Math.abs(a.y-b.y)<2,width+" fighter row");assert.ok(m.y>=a.y+a.height-1,width+" centre below fighters");}
  assert.ok(g.x>=0&&g.x+g.width<=width+1,width+" countdown within screen");
  const columns=await units.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(" ").length);assert.equal(columns,width<=360?2:4);
  const button=await page.locator("#nextFightButton").boundingBox();assert.ok(button&&button.height>=43,width+" touch target");
  assert.equal(await page.locator("#nextFightOpponent").evaluate(e=>e.scrollWidth<=e.clientWidth+1),true,width+" long opponent wraps");
  await page.close();
 }
 console.log("PASS: fight-card responsive layout at 1280/700/430/375/320, balanced fighter panels, countdown reflow, long-name wrapping and touch targets. Static synthetic fixture; no live requests.");
}finally{await browser.close()}
