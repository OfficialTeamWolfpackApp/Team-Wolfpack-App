import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createServer} from "node:http";
import {once} from "node:events";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url),{chromium}=require("playwright");
const dir=resolve(process.argv[2]||"."),original=await readFile(resolve(dir,"service-worker.js"),"utf8");
const version="team-wolfpack-v47-performance2027";
const source=original.replace(/https:\/\/www\.gstatic\.com\/firebasejs\/12\.2\.1\/firebase-(?:app|messaging)-compat\.js/g,"/sdk-stub.js");
assert.ok(!source.includes("https://www.gstatic.com"),"External SDK imports must be stubbed");
const candidatePages=["home.html","pack.html","greig-sloan.html","mrs-wolfie.html","sponsors.html","updates.html","gallery.html","merch.html","live.html","contact.html","socials.html","about.html","wolfpack-home-countdown.js","wolfpack-home-countdown.css","notifications.js"];
const memberPages=["supporter-account.html","member-badges.html","supporter-profile.html","admin-dashboard.html","admin-fights.html","admin-updates.html","admin-supporters.html","admin-gallery.html","admin-tickets.html","fights.html","admin-notifications.html"];
const actual=Object.fromEntries(await Promise.all([...candidatePages,...memberPages,"sponsorship-packages.html","supporter-packages.html","creator-packages.html","brand-partner-packages.html","partnership-recognition.html","sponsorship-application.html","sponsorship-apply.html","admin-mrs-wolfie.html","admin-mrs-wolfie-fights.html","admin-mrs-wolfie-profiles.html","admin-mrs-wolfie-updates.html"].map(async name=>[name,await readFile(resolve(dir,name),"utf8")])));
const manifest=JSON.parse(await readFile(resolve(dir,"development/app-2027/v47-responsive-assets.json"),"utf8"));
const assets=Object.fromEntries(await Promise.all(manifest.map(async m=>["assets/optimized/v47/"+m.asset,await readFile(resolve(dir,"assets/optimized/v47",m.asset))])));
const requestCounts=new Map();
let fixtureOffline=false;
const server=createServer((req,res)=>{
 if(fixtureOffline){req.socket.destroy();return;}
 const name=new URL(req.url,"http://127.0.0.1").pathname.slice(1);
 requestCounts.set(name,(requestCounts.get(name)||0)+1);
 const send=(type,body)=>res.writeHead(200,{"Content-Type":type,"Cache-Control":"no-store"}).end(body);
 if(name==="service-worker.js")return send("application/javascript",source);
 if(name==="sdk-stub.js")return send("application/javascript","self.firebase={initializeApp(){},messaging(){return {onBackgroundMessage(){}}}};");
 if(Object.hasOwn(assets,name))return send("image/webp",assets[name]);
 if(name==="test.html")return send("text/html","<!doctype html><title>Isolated worker test</title>");
 if(Object.hasOwn(actual,name))return send(name.endsWith(".js")?"application/javascript":name.endsWith(".css")?"text/css":"text/html; charset=utf-8",actual[name]);
 if(/^[a-zA-Z0-9._/-]*$/.test(name))return send("text/plain","Fixture:"+name);
 res.writeHead(404).end();
});
server.listen(0,"127.0.0.1");await once(server,"listening");
const origin="http://127.0.0.1:"+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
 const context=await browser.newContext({serviceWorkers:"allow"});
 await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 const page=await context.newPage();await page.goto(origin+"/test.html");
 await page.evaluate(async()=>{await caches.open("team-wolfpack-v46-wolfie2027");await caches.open("unrelated-cache");await navigator.serviceWorker.register("/service-worker.js");await navigator.serviceWorker.ready;});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const keys=await page.evaluate(()=>caches.keys());assert.ok(keys.includes(version));assert.ok(keys.includes("unrelated-cache"));assert.ok(!keys.includes("team-wolfpack-v46-wolfie2027"));
 // Only fetch page source; never execute candidate page scripts or live Firebase logic.
 const paths=[...candidatePages,"sponsorship-packages.html","supporter-packages.html","creator-packages.html","brand-partner-packages.html","sponsorship-application.html","partnership-recognition.html"];
 const read=()=>page.evaluate(async paths=>Promise.all(paths.map(async p=>{const r=await fetch("/"+p);return {status:r.status,body:await r.text()}})),paths);
 const online=await read();assert.ok(online.every(r=>r.status===200));assert.match(online[1].body,/View Greig Sloan corner team profile/);
 assert.match(online[0].body,/homeQuickAccess/);const gallery=online[paths.indexOf("gallery.html")].body;assert.match(gallery,/WOLFPACK PHOTO VIEWER START/);assert.match(gallery,/WOLFPACK VIEWER SWIPE START/);assert.match(gallery,/decoding="async"/);assert.match(gallery,/video.preload\s*=\s*"none"/);
 for(const name of candidatePages.filter(p=>p.endsWith(".html")&&p!=="home.html"&&p!=="greig-sloan.html"&&p!=="mrs-wolfie.html"))assert.match(online[paths.indexOf(name)].body,/WOLFPACK ACCESSIBLE DRAWER START/);
 const memberPaths=["supporter-account.html","member-badges.html","supporter-profile.html?uid=SyntheticMember123","updates.html?update=SyntheticUpdate123","admin-dashboard.html","admin-fights.html","admin-updates.html","admin-supporters.html","admin-notifications.html?source=admin-dashboard","admin-login.html","admin-comments.html","admin-gallery.html","admin-tickets.html","fights.html","fights.html?source=fixture","sponsorship-apply.html","sponsorship-apply.html?package=2027-bronze","admin-mrs-wolfie.html","admin-mrs-wolfie-fights.html","admin-mrs-wolfie-profiles.html","admin-mrs-wolfie-updates.html"];
 const memberOnline=await page.evaluate(async paths=>Promise.all(paths.map(async p=>{const r=await fetch("/"+p);return {status:r.status,body:await r.text()}})),memberPaths);
 assert.ok(memberOnline.every(r=>r.status===200));assert.match(memberOnline[0].body,/WOLFPACK PROFILE TABS START/);assert.match(memberOnline[1].body,/WOLFPACK RANK PRESENTATION START/);assert.match(memberOnline[2].body,/publicProfileContent/);assert.match(memberOnline[3].body,/WOLFPACK FEED FILTER START/);assert.match(memberOnline[4].body,/WOLFPACK ADMIN TOOL SEARCH START/);assert.match(memberOnline[5].body,/WOLFPACK FIGHT LIST START/);assert.match(memberOnline[6].body,/WOLFPACK ADMIN UPDATE LIST START/);assert.match(memberOnline[7].body,/WOLFPACK ADMIN SUPPORTERS START/);assert.match(memberOnline[11].body,/WOLFPACK ADMIN GALLERY SELECTION START/);assert.match(memberOnline[12].body,/WOLFPACK ADMIN TICKET FILTER START/);assert.match(memberOnline[13].body,/WOLFPACK FIGHT SUPPORTER START/);assert.match(memberOnline[15].body,/WOLFPACK MANUAL ENQUIRY START/);assert.match(memberOnline[16].body,/const LIVE_SUBMISSIONS_ENABLED=false/);assert.match(memberOnline[4].body,/WOLFPACK PARTNERSHIP ADMIN START/);assert.match(online[paths.indexOf("sponsorship-application.html")].body,/WOLFPACK PACKAGE COMPARISON START/);assert.match(online[paths.indexOf("sponsors.html")].body,/WOLFPACK SPONSOR SHOWCASE START/);const merch=online[paths.indexOf("merch.html")].body;for(const marker of ["WOLFPACK MERCH FINDER START","WOLFPACK MERCH EDITIONS START","WOLFPACK MERCH PERSONALISATION START","WOLFPACK MERCH ENQUIRY START"])assert.ok(merch.includes(marker));assert.match(memberOnline[4].body,/WOLFPACK MERCH ADMIN START/);for(const marker of ["WOLFPACK NOTIFICATION STATUS START","WOLFPACK NOTIFICATION BANNER START","WOLFPACK NOTIFICATION PREFERENCES START"])assert.ok(online[0].body.includes(marker));assert.match(online[paths.indexOf("notifications.js")].body,/teamWolfpackNotificationsReady/);assert.match(memberOnline[8].body,/WOLFPACK ADMIN NOTIFICATION REVIEW START/);
 await page.evaluate(async ({paths,version})=>{const current=await caches.open(version),stale=await caches.open("unrelated-cache");for(const p of paths){if(await current.match("/"+p))throw Error("Member page cached");await stale.put("/"+p,new Response("STALE_MEMBER_CONTENT"))}}, {paths:memberPaths,version});
 const small="assets/optimized/v47/team-wolfpack-banner-new-768.webp",large="assets/optimized/v47/team-wolfpack-banner-new-2046.webp",other="assets/optimized/v47/fights-banner-768.webp",otherLarge="assets/optimized/v47/fights-banner-1672.webp";
 const photo=path=>page.evaluate(async p=>{const r=await fetch("/"+p);return {status:r.status,size:(await r.arrayBuffer()).byteLength,type:r.headers.get("Content-Type")}},path);
 assert.equal(requestCounts.get(small),1);assert.equal(requestCounts.get(large),undefined);
 assert.equal((await photo(small)).size,assets[small].length);assert.equal(requestCounts.get(small),1);
 assert.equal((await photo(other)).size,assets[other].length);assert.equal((await photo(other)).size,assets[other].length);assert.equal(requestCounts.get(other),1);
 await photo(other+"?v=1");assert.equal(await page.evaluate(async ({version,other})=>!!(await (await caches.open(version)).match("/"+other+"?v=1")),{version,other}),false);
 fixtureOffline=true;server.closeAllConnections();
 await context.setOffline(true);
 assert.equal((await photo(large)).size,assets[small].length);assert.equal((await photo(otherLarge)).size,assets[other].length);assert.equal((await photo("assets/optimized/v47/bry-kelly-480.webp")).status,503);
 console.log("PASS: installed worker caches WebP once, preserves on-demand policy and supplies same-artwork fallback offline.");
 const memberOffline=await page.evaluate(async paths=>Promise.all(paths.map(async p=>{const r=await fetch("/"+p);return {status:r.status,body:await r.text()}})),memberPaths);
 assert.ok(memberOffline.every(r=>r.status===503&&!r.body.includes("STALE_MEMBER_CONTENT")));assert.match(online[paths.indexOf("mrs-wolfie.html")].body,/wolfieOfflineNotice/);assert.match(online[paths.indexOf("mrs-wolfie.html")].body,/wolfiePartnershipTitle/);const offline=await read();assert.deepEqual(offline,online);
 const missing=await page.evaluate(async()=>{const r=await fetch("/not-precached.html");return r.status});assert.equal(missing,503);
 console.log("PASS: installed Chromium worker v47, admin/shared announcement/member pages network-only, stale member/admin/fight/enquiry fallback denied, old cache removed, 18 page and 3 script/style asset responses identical online/offline, missing page returns 503. SDK stubbed; no live Firebase or page scripts.");
 await context.close();
}finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))}

