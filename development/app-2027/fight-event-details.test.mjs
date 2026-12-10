import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","fights.html"),"utf8")).replace(/\r\n?/g,"\n");
const logic=html.match(/\/\/ WOLFPACK EVENT DETAILS START([\s\S]*?)\/\/ WOLFPACK EVENT DETAILS END/)?.[1];
const escape=html.match(/function escapeHTML\(value\)\{[\s\S]*?\n\}/)?.[0];const date=html.slice(html.indexOf("function formatDate(fight)"),html.indexOf("/* =========================================\n   FALLBACK IMAGES"));
assert.ok(logic&&escape&&date);const ctx=vm.createContext({encodeURIComponent});vm.runInContext(escape+date+logic,ctx);
assert.equal(ctx.eventVenueLink("Venue TBA"),"");assert.equal(ctx.eventVenueLink(" "), "");
assert.equal(ctx.eventVenueLink("Dudley Hall & Arena"),"https://www.google.com/maps/search/?api=1&query=Dudley%20Hall%20%26%20Arena");
const data=[{eventName:"<Event>",fightDate:"2027-03-27",venue:"Dudley Hall & Arena",promotion:"Example Promotion",fightType:"Example title"},{eventName:"Next fight",venue:"TBA",fightDate:"TBA"}];
assert.match(ctx.renderEventDetails(data[0]),/&lt;Event&gt;/);assert.doesNotMatch(ctx.renderEventDetails(data[1]),/maps\/search/);
if(process.argv.includes("--static")){console.log("PASS: venue map encoding, TBA gate and escaped event fields.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+escape+date+logic+'\ndocument.querySelector("#ticketCentreList").innerHTML='+JSON.stringify(data)+'.map(renderEventDetails).join("");</script></body>'));
  const details=page.locator(".fight-event-details");assert.equal(await details.count(),2);
  assert.equal(await details.first().locator("dl").isVisible(),false);await details.first().locator("summary").click();
  assert.match(await details.first().textContent(),/<Event>/);assert.match(await details.first().textContent(),/27 MARCH 2027/);
  assert.match(await details.first().textContent(),/Example Promotion/);assert.equal(await details.first().locator("a").getAttribute("rel"),"noopener noreferrer");
  await details.nth(1).locator("summary").click();assert.equal(await details.nth(1).locator("a").count(),0);assert.match(await details.nth(1).textContent(),/Venue location to be confirmed/);
  for(const d of await details.all()){const b=await d.boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=width+1);assert.ok(await d.evaluate(e=>e.scrollWidth<=e.clientWidth+2))}
  await page.close();
 }
 console.log("PASS: expandable event details, supplied dates/promotions, encoded venue map query, TBA handling, escaped text and responsive layout at 1280/700/375/320. Synthetic fixtures; no Firebase or external map requests.");
}finally{await browser.close()}
