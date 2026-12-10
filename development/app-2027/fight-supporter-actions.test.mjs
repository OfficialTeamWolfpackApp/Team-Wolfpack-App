import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=(await readFile(resolve(process.argv[2]||".","fights.html"),"utf8")).replace(/\r\n?/g,"\n");
const get=name=>html.match(new RegExp("// WOLFPACK "+name+" START([\\s\\S]*?)// WOLFPACK "+name+" END"))?.[1];
const escape=html.match(/function escapeHTML\(value\)\{[\s\S]*?\n\}/)?.[0];
const date=html.slice(html.indexOf("function formatDate(fight)"),html.indexOf("/* =========================================\n   FALLBACK IMAGES"));
const presentation=get("TICKET PRESENTATION"),centre=get("TICKET CENTRE");
assert.ok(escape&&date&&presentation&&centre);
const logic=escape+date+presentation+centre;
const ctx=vm.createContext({URL,URLSearchParams,encodeURIComponent,document:{querySelectorAll:()=>[]}});
vm.runInContext(logic,ctx);
const fight={status:"upcoming",fighterName:"Mrs Wolfie",opponent:"A & B",eventName:"Example <Fight>",venue:"Hall & Arena",fightDate:"2027-03-27",dateTimestamp:10};
const tba={status:"upcoming",eventName:"Unknown date",fightDate:"TBA",venue:"TBA"};
const calendar=f=>new URL(ctx.fightCalendarURL(f));
assert.equal(calendar(fight).origin,"https://calendar.google.com");
assert.equal(calendar(fight).searchParams.get("dates"),"20270327/20270328");
assert.equal(calendar(fight).searchParams.get("text"),"Mrs Wolfie vs A & B");
assert.equal(calendar(fight).searchParams.get("location"),"Hall & Arena");
assert.equal(calendar({...fight,dateEnd:"2027-03-29"}).searchParams.get("dates"),"20270327/20270330");
assert.equal(calendar({...fight,venue:"Venue TBA"}).searchParams.has("location"),false);
assert.equal(ctx.confirmedCalendarDate("2028-02-29"),"2028-02-29");
for(const f of [tba,{...fight,status:"postponed"},{...fight,dateTba:true},{...fight,fightDate:"2027-02-29"},{...fight,fightDate:"2027-04-31"},{...fight,dateEnd:"2027-03-26"}])assert.equal(ctx.fightCalendarURL(f),"");
assert.match(ctx.fightShareText(fight),/Mrs Wolfie vs A & B\nExample <Fight>\n27 MARCH 2027\nHall & Arena\nhttps:\/\/app\.officialteamwolfpack\.com\/fights\.html#ticketCentre/);
if(process.argv.includes("--static")){console.log("PASS: calendar date validation, all-day ranges, TBA/postponed gate, encoded fields and share text.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const setup='Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async text=>{if(window.copyFail)throw Error("fixture");window.copied=text}}});updateTicketCentre('+JSON.stringify([fight,tba])+',{ready:true,failedSources:[]});';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>"<script>"+logic+setup+"</script></body>"));
  const actions=page.locator(".fight-supporter-actions");assert.equal(await actions.count(),2);
  const link=actions.first().locator("a");assert.equal(await link.getAttribute("rel"),"noopener noreferrer");
  assert.equal(new URL(await link.getAttribute("href")).searchParams.get("dates"),"20270327/20270328");
  assert.equal(await actions.nth(1).locator("a").count(),0);
  await actions.first().locator("button").click();
  await page.waitForFunction(()=>window.copied?.includes("Mrs Wolfie vs A & B"));
  assert.match(await actions.first().locator('[role="status"]').textContent(),/copied/);
  await page.evaluate(()=>window.copyFail=true);await actions.nth(1).locator("button").click();
  await page.waitForFunction(()=>document.querySelectorAll(".fight-share-status")[1].textContent.includes("Unable to copy"));
  for(const control of await actions.locator("a,button").all()){const b=await control.boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1)}
  await page.close();
 }
 console.log("PASS: confirmed calendar dates, all-day ranges, TBA/postponed gates, encoded details, clipboard success/failure and touch controls at 1280/700/375/320. Synthetic fixtures; no calendar events, external sharing or Firebase.");
}finally{await browser.close()}
