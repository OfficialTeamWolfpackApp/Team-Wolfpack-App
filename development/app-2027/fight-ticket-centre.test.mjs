import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","fights.html"),"utf8")).replace(/\r\n?/g,"\n");
const get=(name)=>html.match(new RegExp("// WOLFPACK "+name+" START([\\s\\S]*?)// WOLFPACK "+name+" END"))?.[1];
const presentation=get("TICKET PRESENTATION"),centre=get("TICKET CENTRE");
const escape=html.match(/function escapeHTML\(value\)\{[\s\S]*?\n\}/)?.[0];
const date=html.slice(html.indexOf("function formatDate(fight)"),html.indexOf("/* =========================================\n   FALLBACK IMAGES"));
assert.ok(presentation&&centre&&escape&&date);new vm.Script(escape+date+presentation+centre);
const data=[{status:"upcoming",fighterName:"Mrs Wolfie",opponent:"<Example>",eventName:"Fight A",venue:"Dudley Hall",dateTimestamp:20,ticketStatus:"available",ticketUrl:"https://fixture.invalid/booking",ticketPrice:25},{status:"upcoming",fighterName:"Mrs Wolfie",eventName:"Fight B",dateTimestamp:10,ticketStatus:"sold-out",ticketUrl:"https://fixture.invalid/booking"},{status:"upcoming",eventName:"TBA fight",dateTimestamp:0},{status:"postponed",eventName:"Postponed",ticketUrl:"https://fixture.invalid/booking"}];
const ctx=vm.createContext({URL,document:{querySelectorAll:()=>[]}});vm.runInContext(escape+presentation+centre,ctx);
assert.deepEqual(Array.from(ctx.selectTicketCentre(data,"all"),f=>f.eventName),["Fight B","Fight A","TBA fight"]);
assert.equal(ctx.selectTicketCentre(data,"bookable").length,1);
if(process.argv.includes("--static")){console.log("PASS: ticket centre eligibility and date ordering.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const setup='window.seed=()=>updateTicketCentre('+JSON.stringify(data)+',{ready:true,failedSources:[]});window.partial=()=>updateTicketCentre('+JSON.stringify(data)+',{ready:true,failedSources:["source"]});';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+escape+date+presentation+centre+setup+"</script></body>"));
  const cards=page.locator(".ticket-centre-card"),status=page.locator("#ticketCentreStatus");
  assert.match(await status.textContent(),/Loading/);await page.evaluate(()=>seed());
  assert.equal(await cards.count(),3);assert.match(await cards.first().textContent(),/Fight B/);
  assert.equal(await page.locator("#ticketCentreList .ticket-button").count(),1);
  await page.locator('[data-ticket-filter="bookable"]').click();assert.equal(await cards.count(),1);assert.match(await cards.first().textContent(),/<Example>/);
  assert.equal(await page.locator('[data-ticket-filter="bookable"]').getAttribute("aria-pressed"),"true");
  await page.evaluate(()=>partial());assert.match(await status.textContent(),/Some fight sources are unavailable/);
  await page.locator('[data-ticket-filter="all"]').click();assert.equal(await cards.count(),3);
  for(const card of await cards.all()){const b=await card.boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=width+1);assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+2))}
  await page.close();
 }
 console.log("PASS: dedicated ticket centre, upcoming-only records, booking filter, confirmed-date sorting, TBA last, escaped event details, partial-source messages and responsive cards at 1280/700/375/320. Synthetic fixtures; no Firebase or purchases.");
}finally{await browser.close()}
