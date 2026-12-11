import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
const root=resolve(process.argv[2]||"."),read=p=>readFile(resolve(root,p),"utf8");
const footers=["about.html","billy-burton.html","bry-kelly.html","contact.html","fights.html","greig-sloan.html","home.html","kelly-mcsporran.html","merch.html","mr-wolfie.html","mrs-wolfie.html","pack.html","richard-davies.html","socials.html","sponsors.html","sponsorship-apply.html","supporter-profile.html","updates.html"];
for(const p of footers){const source=await read(p);assert.match(source,/© (?:<span class="copyright-year">)?2027(?:<\/span>|\s+TEAM WOLFPACK)/,p);assert.doesNotMatch(source,/© (?:<span class="copyright-year">)?2026(?:<\/span>|\s+TEAM WOLFPACK)/,p)}
const [home,index,welcome,worker,rawManifest]=await Promise.all(["home.html","index.html","welcome-to-pack.html","service-worker.js","manifest.json"].map(read));
assert.match(home,/<title>TEAM WOLFPACK \| OFFICIAL 2027 APP<\/title>/);assert.match(home,/OFFICIAL TEAM WOLFPACK • 2027 APP/);
assert.match(index,/<title>Welcome \| Team Wolfpack 2027 App<\/title>/);assert.match(index,/Official Team Wolfpack 2027 App/);
assert.match(welcome,/class="edition-label">OFFICIAL 2027 APP<\/p>/);
const manifest=JSON.parse(rawManifest);assert.equal(manifest.name,"Team Wolfpack");assert.equal(manifest.short_name,"Team Wolfpack");assert.equal(manifest.start_url,"./index.html");assert.equal(manifest.scope,"./");assert.equal(manifest.display,"standalone");assert.match(manifest.description,/Official Team Wolfpack 2027 App/);
assert.deepEqual(manifest.icons.map(i=>[i.src,i.sizes]),[["./icon-192.png","192x192"],["./icon-512.png","512x512"]]);
assert.match(worker,/team-wolfpack-v50-ui-polish2027/);
assert.match(welcome,/href="home\.html" class="guest"/);assert.match(index,/window\.location\.assign\("welcome-to-pack\.html"\)/);
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [320,375,768,1280]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  for(const [html,selector] of [[home,".quick-access-label"],[welcome,".edition-label"]]){
   await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,""));
   const label=page.locator(selector);assert.match(await label.textContent(),/2027 APP/);
   const b=await label.boundingBox();assert.ok(b&&b.x>=-1&&b.x+b.width<=width+1,selector+" at "+width);assert.ok(await label.evaluate(e=>e.scrollWidth<=e.clientWidth+2),selector+" text overflow");
  }
  await page.close();
 }
 console.log("PASS: 18 updated copyright footers, official 2027 launch/home/welcome presentation, unchanged installed app identity and icons, V50 cache version, branding fits at 320/375/768/1280. No network or live changes.");
}finally{await browser.close()}
