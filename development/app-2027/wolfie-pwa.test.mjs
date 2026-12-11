import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import vm from "node:vm";
const origin="https://wolfpack-demo.invalid";
const source=await readFile(resolve(process.argv[2]||".","service-worker.js"),"utf8");
const current="team-wolfpack-v46-wolfie2027",old="team-wolfpack-v45-notifications2027";
const stores=new Map([[old,new Map() ],["unrelated-cache",new Map()]]);
const key=request=>new URL(typeof request==="string"?request:request.url,origin+"/").href;
const open=async name=>{if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name);return {put:async(r,v)=>store.set(key(r),v.clone()),match:async r=>store.get(key(r))?.clone()}};
const caches={open,keys:async()=>[...stores.keys()],delete:async n=>stores.delete(n),match:async r=>{for(const n of stores.keys()){const found=await (await open(n)).match(r);if(found)return found}}};
const handlers={},requests=[];let offline=false,claimed=false,skipped=false;
const self={location:{origin},registration:{scope:origin+"/"},addEventListener:(n,f)=>handlers[n]=f,skipWaiting:()=>{skipped=true},clients:{claim:async()=>{claimed=true}}};
const sandbox={self,caches,URL,Response,console,importScripts:()=>{},firebase:{initializeApp:()=>{},messaging:()=>({onBackgroundMessage:()=>{}})},fetch:async(r,options)=>{requests.push({url:key(r),options});if(offline)throw Error("Synthetic offline");return new Response("candidate:"+key(r),{status:200})}};
vm.runInNewContext(source,sandbox,{timeout:1000});
const event=async type=>{let pending;handlers[type]({waitUntil:p=>{pending=p}});await pending};
await event("install");assert.ok(skipped);
const pages=["home.html","pack.html","mrs-wolfie.html","greig-sloan.html","sponsors.html","updates.html","gallery.html","merch.html","live.html","contact.html","socials.html","about.html","sponsorship-packages.html","supporter-packages.html","creator-packages.html","brand-partner-packages.html","sponsorship-application.html","partnership-recognition.html","wolfpack-home-countdown.js","wolfpack-home-countdown.css","notifications.js"];
for(const p of pages)assert.ok(await (await open(current)).match("./"+p),p);
await event("activate");assert.ok(claimed);assert.equal(stores.has(old),false);assert.equal(stores.has("unrelated-cache"),true);
async function navigate(path){let pending;handlers.fetch({request:{url:origin+"/"+path,method:"GET",mode:"navigate"},respondWith:p=>{pending=p}});return pending}
for(const p of pages){const response=await navigate(p);assert.equal(await response.text(),"candidate:"+origin+"/"+p)}
const memberPaths=["supporter-account.html","member-badges.html","supporter-profile.html?uid=SyntheticMember123","updates.html?update=SyntheticUpdate123","admin-dashboard.html","admin-fights.html","admin-mrs-wolfie.html","admin-mrs-wolfie-fights.html","admin-mrs-wolfie-profiles.html","admin-mrs-wolfie-updates.html","admin-updates.html","admin-supporters.html","admin-notifications.html?source=admin-dashboard","admin-login.html","admin-comments.html","admin-gallery.html","admin-tickets.html","fights.html","fights.html?source=fixture","sponsorship-apply.html","sponsorship-apply.html?package=2027-bronze"];
for(const p of memberPaths){
 const response=await navigate(p);assert.equal(response.status,200);
 assert.equal(await (await open(current)).match("./"+p),undefined);
 await (await open("unrelated-cache")).put("./"+p,new Response("STALE_MEMBER_CONTENT"));
}
offline=true;
for(const p of memberPaths){const response=await navigate(p);assert.equal(response.status,503);assert.doesNotMatch(await response.text(),/STALE_MEMBER_CONTENT/);}

for(const p of pages){const response=await navigate(p);assert.equal(await response.text(),"candidate:"+origin+"/"+p)}
const unavailable=await navigate("not-cached.html");assert.equal(unavailable.status,503);
await assert.rejects(navigate("mia-serrio.jpeg"),/Synthetic offline/);
let intercepted=false;handlers.fetch({request:{url:"https://outside.invalid/data",method:"GET",mode:"cors"},respondWith:()=>{intercepted=true}});assert.equal(intercepted,false);
assert.ok(requests.every(r=>r.url.startsWith(origin+"/")));
console.log("PASS: simulated worker install/activate, v46 cache, admin/shared announcement/member pages network-only, stale member and enquiry fallback denied, old-cache cleanup, 18 pages and 3 script/style assets online/offline, fight/ticket pages fail closed offline, external bypass. No browser or Firebase access.");


const profile=await readFile(resolve(process.argv[2]||".","mrs-wolfie.html"),"utf8");
const noticeCode=profile.match(/\/\/ V46 WOLFIE OFFLINE NOTICE START([\s\S]*?)\/\/ V46 WOLFIE OFFLINE NOTICE END/)?.[1];assert.ok(noticeCode);
const notice={hidden:true},nav={onLine:false},events={};
vm.runInNewContext(noticeCode,{document:{getElementById:()=>notice},navigator:nav,window:{addEventListener:(n,f)=>events[n]=f}});
assert.equal(notice.hidden,false);nav.onLine=true;events.online();assert.equal(notice.hidden,true);nav.onLine=false;events.offline();assert.equal(notice.hidden,false);
const adminProfiles=await readFile(resolve(process.argv[2]||".","admin-mrs-wolfie-profiles.html"),"utf8");assert.match(adminProfiles,/href="admin-dashboard.html#admin-mrs-wolfie"/);
console.log("PASS: offline notice toggles on connection changes and existing admin profile return destination is valid.");
