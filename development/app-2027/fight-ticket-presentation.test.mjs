import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","fights.html"),"utf8");
const logic=html.match(/\/\/ WOLFPACK TICKET PRESENTATION START([\s\S]*?)\/\/ WOLFPACK TICKET PRESENTATION END/)?.[1];
const escape=html.match(/function escapeHTML\(value\)\{[\s\S]*?\n\}/)?.[0];
assert.ok(logic&&escape);const ctx=vm.createContext({URL});vm.runInContext(escape+logic,ctx);
const booking="https://tickets.example.invalid/event";
const data=[{status:"upcoming",ticketStatus:"available",ticketUrl:booking,ticketPrice:25},{status:"upcoming",ticketStatus:"limited",ticketUrl:booking},{status:"upcoming",ticketStatus:"sold-out",ticketUrl:booking},{status:"upcoming",ticketStatus:"coming-soon",ticketUrl:booking},{status:"upcoming",ticketStatus:"available",ticketUrl:"javascript:alert(1)",ticketPrice:-1},{status:"upcoming",ticketUrl:booking},{status:"postponed",ticketUrl:booking}];
const results=data.map(ctx.ticketPresentation);
assert.equal(results[0].price,"£25.00");assert.equal(results[0].url,booking);assert.equal(results[1].url,booking);
for(const n of [2,3,4,6])assert.equal(results[n].url,"");
assert.equal(results[4].price,"");assert.equal(results[5].label,"BOOKING LINK PROVIDED");
assert.equal(ctx.ticketPresentation({status:"upcoming",ticketUrl:"https://user:pass@example.invalid"}).url,"");
assert.equal(ctx.ticketPresentation({status:"upcoming",ticketPrice:0}).price,"£0.00");
if(process.argv.includes("--static")){console.log("PASS: ticket availability, prices and safe booking URLs.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,700,430,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const script=escape+logic+'\nconst target=document.querySelector("#liveFights");target.innerHTML='+JSON.stringify(data)+'.map(renderTicketInformation).join("");';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+script+"</script></body>"));
  const cards=page.locator(".ticket-summary");assert.equal(await cards.count(),7);
  assert.equal(await cards.first().locator(".ticket-price span").textContent(),"£25.00");
  assert.equal(await cards.first().locator("a").getAttribute("rel"),"noopener noreferrer");
  assert.equal(await page.locator(".ticket-summary a").count(),3);
  assert.match(await cards.nth(2).textContent(),/SOLD OUT/);
  assert.match(await cards.nth(3).textContent(),/COMING SOON/);
  assert.match(await cards.nth(4).textContent(),/No booking link/);
  for(const link of await page.locator(".ticket-summary a").all()){const b=await link.boundingBox();assert.ok(b&&b.height>=44)}
  for(const card of await cards.all()){const b=await card.boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=width+1);assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+2))}
  await page.close();
 }
 console.log("PASS: public ticket status, safe booking destinations, price formatting, missing links, sold-out/coming-soon/postponed gates and responsive ticket cards at 1280/700/430/375/320. Synthetic fixtures; no Firebase or purchases.");
}finally{await browser.close()}
