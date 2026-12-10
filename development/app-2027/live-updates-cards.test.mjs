import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","updates.html"),"utf8");
const basic=html.slice(html.indexOf("function safeText(value)"),html.indexOf("// WOLFPACK FEED FILTER START"));
const render=html.match(/\/\/ WOLFPACK FEED FILTER START([\s\S]*?)\/\/ WOLFPACK FEED FILTER END/)?.[1];
assert.ok(basic&&render);const ctx=vm.createContext({URL,document:{baseURI:"https://wolfpack.invalid/"}});vm.runInContext(basic+render,ctx);
assert.equal(ctx.boundedMediaNumber("bad",50,0,100),50);assert.equal(ctx.boundedMediaNumber(999,100,100,300),300);
assert.equal(ctx.mediaURL("javascript:alert(1)"),"");assert.equal(ctx.mediaURL("https://user:pass@example.invalid/a"),"");
assert.equal(ctx.mediaURL("poster.jpg"),"https://wolfpack.invalid/poster.jpg");
if(process.argv.includes("--static")){console.log("PASS: media URL validation and finite crop/zoom bounds.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const data=[
 {id:"a",title:"A".repeat(100),message:"First line\nSecond line "+("long".repeat(65)),type:"announcement",image:"https://fixture.invalid/poster.svg",imageRatio:"4:5",imagePositionX:"invalid",imageZoom:"bad",linkURL:"https://fixture.invalid/info",linkText:"Read more"},
 {id:"b",title:"Full poster",type:"fight",image:"https://fixture.invalid/poster.svg",imageRatio:"full",imageZoom:300},
 {id:"c",title:"Unhealthy media",image:"https://fixture.invalid/missing.svg",video:"https://fixture.invalid/missing.mp4",linkURL:"javascript:alert(1)"},
 {id:"d",title:"",image:"javascript:alert(1)",video:"data:text/html,unsafe"}
];
try{
 for(const width of [1280,700,430,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});
  await page.route("**/*",r=>r.request().url()==="https://fixture.invalid/poster.svg"?r.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="125"><rect width="100" height="125" fill="blue"/></svg>'}):r.abort());
  const script='const updatesFeed=document.querySelector("#updatesFeed");let allUpdates='+JSON.stringify(data)+',currentFilter="all",currentSearch="",feedReady=true,feedFailed=false;function clearCommunityListeners(){}function attachCommunity(){}\n'+basic+render+'\nrenderUpdates();';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+script+"</script></body>"));
  const cards=page.locator(".update-card");assert.equal(await cards.count(),4);
  await cards.nth(0).scrollIntoViewIfNeeded();await cards.nth(1).scrollIntoViewIfNeeded();await cards.nth(2).scrollIntoViewIfNeeded();
  await cards.nth(2).locator(".media-unavailable").first().waitFor({state:"visible"});
  const img=cards.nth(0).locator("img");assert.equal(await img.evaluate(e=>e.style.objectPosition),"50% 50%");
  assert.equal(await img.evaluate(e=>e.style.transform),"scale(1)");
  assert.equal(await cards.nth(1).locator("img").evaluate(e=>e.style.transform),"none");
  assert.equal(await cards.nth(0).locator('a[target="_blank"]').getAttribute("rel"),"noopener noreferrer");
  assert.equal(await cards.nth(2).locator('a[target="_blank"]').count(),0);
  assert.equal(await cards.nth(3).locator("img,video").count(),0);
  assert.equal(await cards.nth(3).locator("h2").textContent(),"Team Wolfpack update");
  for(const card of await cards.all()){
   assert.ok(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   const overflow=await card.evaluate(e=>{const b=e.getBoundingClientRect();return [...e.querySelectorAll(".update-title,.update-message,.update-image-frame,.update-top")].some(x=>{const r=x.getBoundingClientRect();return r.left<b.left-1||r.right>b.right+1||x.scrollWidth>x.clientWidth+2})});assert.equal(overflow,false,"Overflow at "+width);
  }
  await page.close();
 }
 console.log("PASS: announcement cards at 1280/700/430/375/320, long text, media crop and full poster, broken-media fallback, safe links and default title. Synthetic fixtures; no Firebase.");
}finally{await browser.close()}
