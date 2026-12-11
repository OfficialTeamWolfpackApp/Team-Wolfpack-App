import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import vm from "node:vm";
const origin="https://wolfpack-demo.invalid";
const source=await readFile(resolve(process.argv[2]||".","service-worker.js"),"utf8");
const current="team-wolfpack-v50-ui-polish2027",old="team-wolfpack-v50-official2027";
const stores=new Map([[old,new Map() ],["unrelated-cache",new Map()]]);
const key=request=>new URL(typeof request==="string"?request:request.url,origin+"/").href;
const open=async name=>{if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name);return {put:async(r,v)=>store.set(key(r),v.clone()),match:async r=>store.get(key(r))?.clone()}};
const caches={open,keys:async()=>[...stores.keys()],delete:async n=>stores.delete(n),match:async r=>{for(const n of stores.keys()){const found=await (await open(n)).match(r);if(found)return found}}};
const handlers={},requests=[];let offline=false,claimed=false,skipped=false,active=0,peak=0,badImageType=false;
const self={location:{origin},registration:{scope:origin+"/"},addEventListener:(n,f)=>handlers[n]=f,skipWaiting:()=>{skipped=true},clients:{claim:async()=>{claimed=true}}};
const sandbox={self,caches,URL,Response,console,importScripts:()=>{},firebase:{initializeApp:()=>{},messaging:()=>({onBackgroundMessage:()=>{}})},fetch:async(r,options)=>{requests.push({url:key(r),options});if(offline)throw Error("Synthetic offline");active++;peak=Math.max(peak,active);await Promise.resolve();active--;return new Response("candidate:"+key(r),{status:200,headers:{"Content-Type":key(r).includes(".webp")&&!badImageType?"image/webp":"text/plain"}})}};
vm.runInNewContext(source,sandbox,{timeout:1000});
const event=async type=>{let pending;handlers[type]({waitUntil:p=>{pending=p}});await pending};
await event("install");assert.ok(skipped);assert.equal(peak,3);
const pages=["index.html","welcome-to-pack.html","home.html","pack.html","mrs-wolfie.html","greig-sloan.html","sponsors.html","updates.html","gallery.html","merch.html","live.html","contact.html","socials.html","about.html","sponsorship-packages.html","supporter-packages.html","creator-packages.html","brand-partner-packages.html","sponsorship-application.html","partnership-recognition.html","wolfpack-home-countdown.js","wolfpack-home-countdown.css","notifications.js"];
for(const p of pages)assert.ok(await (await open(current)).match("./"+p),p);
await event("activate");assert.ok(claimed);assert.equal(stores.has(old),false);assert.equal(stores.has("unrelated-cache"),true);
async function navigate(path,headers=new Headers()){let pending;handlers.fetch({request:{url:origin+"/"+path,method:"GET",mode:"navigate",headers},respondWith:p=>{pending=p}});return pending}
for(const p of pages){const response=await navigate(p);assert.equal(await response.text(),"candidate:"+origin+"/"+p)}
const memberPaths=["supporter-account.html","member-badges.html","supporter-profile.html?uid=SyntheticMember123","updates.html?update=SyntheticUpdate123","admin-dashboard.html","admin-fights.html","admin-mrs-wolfie.html","admin-mrs-wolfie-fights.html","admin-mrs-wolfie-profiles.html","admin-mrs-wolfie-updates.html","admin-updates.html","admin-supporters.html","admin-notifications.html?source=admin-dashboard","admin-login.html","admin-comments.html","admin-gallery.html","admin-tickets.html","fights.html","fights.html?source=fixture","sponsorship-apply.html","sponsorship-apply.html?package=2027-bronze"];
for(const p of memberPaths){
 const response=await navigate(p);assert.equal(response.status,200);
 assert.equal(await (await open(current)).match("./"+p),undefined);
 assert.equal(requests.at(-1).options.cache,"no-store");
 await (await open("unrelated-cache")).put("./"+p,new Response("STALE_MEMBER_CONTENT"));
}
const small="assets/optimized/v47/team-wolfpack-banner-new-768.webp",large="assets/optimized/v47/team-wolfpack-banner-new-2046.webp",other="assets/optimized/v47/fights-banner-768.webp",otherLarge="assets/optimized/v47/fights-banner-1672.webp";
assert.ok(await (await open(current)).match("./"+small));assert.equal(await (await open(current)).match("./"+large),undefined);
const before=requests.length;assert.equal((await navigate(small)).status,200);assert.equal(requests.length,before);
await navigate(other);const after=requests.length;await navigate(other);assert.equal(requests.length,after);
await navigate(other+"?v=1");assert.equal(await (await open(current)).match("./"+other+"?v=1"),undefined);
await navigate(otherLarge,new Headers({"Range":"bytes=0-10"}));assert.equal(await (await open(current)).match("./"+otherLarge),undefined);
badImageType=true;await navigate("assets/optimized/v47/bry-kelly-480.webp");badImageType=false;assert.equal(await (await open(current)).match("./assets/optimized/v47/bry-kelly-480.webp"),undefined);
await (await open("unrelated-cache")).put("./unrelated.html",new Response("UNRELATED_STALE"));
const authPath="authorised-fixture.json";
assert.equal((await navigate(authPath,new Headers({Authorization:"Bearer synthetic"}))).status,200);
assert.equal(await (await open(current)).match("./"+authPath),undefined);
await (await open(current)).put("./"+authPath,new Response("STALE_AUTH_CONTENT"));
for(const p of memberPaths)await (await open(current)).put("./"+p,new Response("STALE_MEMBER_CONTENT"));
offline=true;
const forbidden=await navigate(authPath,new Headers({Authorization:"Bearer synthetic"}));
assert.equal(forbidden.status,503);assert.doesNotMatch(await forbidden.text(),/STALE_AUTH_CONTENT/);
assert.equal(await (await navigate(large)).text(),"candidate:"+origin+"/"+small);
assert.equal(await (await navigate(otherLarge)).text(),"candidate:"+origin+"/"+other);
assert.equal((await navigate("assets/optimized/v47/bry-kelly-480.webp")).status,503);
assert.equal((await navigate("unrelated.html")).status,503);
console.log("PASS: bounded install concurrency, cache-first WebP repeat requests, exact URL policy, resize fallback, unrelated-cache isolation and unavailable artwork handling.");
for(const p of memberPaths){const response=await navigate(p);assert.equal(response.status,503);assert.doesNotMatch(await response.text(),/STALE_MEMBER_CONTENT/);}

for(const p of pages){const response=await navigate(p);assert.equal(await response.text(),"candidate:"+origin+"/"+p)}
const unavailable=await navigate("not-cached.html");assert.equal(unavailable.status,503);
await assert.rejects(navigate("mia-serrio.jpeg"),/Synthetic offline/);
let intercepted=false;handlers.fetch({request:{url:"https://outside.invalid/data",method:"GET",mode:"cors"},respondWith:()=>{intercepted=true}});assert.equal(intercepted,false);
assert.ok(requests.every(r=>r.url.startsWith(origin+"/")));
console.log("PASS: simulated worker install/activate, V50 maintenance cache, admin/shared announcement/member pages network-only, stale member and enquiry fallback denied, old-cache cleanup, 20 pages and 3 script/style assets online/offline, fight/ticket pages fail closed offline, external bypass. No browser or Firebase access.");


const profile=await readFile(resolve(process.argv[2]||".","mrs-wolfie.html"),"utf8");
const noticeCode=profile.match(/\/\/ V46 WOLFIE OFFLINE NOTICE START([\s\S]*?)\/\/ V46 WOLFIE OFFLINE NOTICE END/)?.[1];assert.ok(noticeCode);
const notice={hidden:true},nav={onLine:false},events={};
vm.runInNewContext(noticeCode,{document:{getElementById:()=>notice},navigator:nav,window:{addEventListener:(n,f)=>events[n]=f}});
assert.equal(notice.hidden,false);nav.onLine=true;events.online();assert.equal(notice.hidden,true);nav.onLine=false;events.offline();assert.equal(notice.hidden,false);
const adminProfiles=await readFile(resolve(process.argv[2]||".","admin-mrs-wolfie-profiles.html"),"utf8");assert.match(adminProfiles,/href="admin-dashboard.html#admin-mrs-wolfie"/);
console.log("PASS: offline notice toggles on connection changes and existing admin profile return destination is valid.");
