import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import vm from "node:vm";
const root=resolve(process.argv[2]||".");
const [worker,foreground,home]=await Promise.all(["service-worker.js","notifications.js","home.html"].map(p=>readFile(resolve(root,p),"utf8")));
const extract=s=>s.match(/\/\/ WOLFPACK NOTIFICATION TARGET START([\s\S]*?)\/\/ WOLFPACK NOTIFICATION TARGET END/)?.[1];
assert.ok(extract(worker));assert.equal(extract(worker),extract(foreground));
const base="https://wolfpack-demo.invalid/",fallback=base+"updates.html",ctx=vm.createContext({URL});vm.runInContext(extract(worker),ctx);
for(const [payload,expected] of [
 [{data:{updateId:"abc-123",url:"./updates.html"}},fallback+"?update=abc-123"],
 [{FCM_MSG:{data:{updateId:"nested_1"}}},fallback+"?update=nested_1"],
 [{FCM_MSG:{data:{Link:"./fights.html"}}},base+"fights.html"],
 [{data:{url:"./updates.html?update=abc"}},fallback+"?update=abc"],
 [{data:{url:"https://evil.invalid/"}},fallback],
 [{data:{url:"javascript:alert(1)"}},fallback],
 [{data:{url:"//evil.invalid/"}},fallback],
 [{data:{url:"https://user:pass@wolfpack-demo.invalid/"}},fallback],
 [{data:{url:"./updates.html?update=../bad"}},fallback],
 [{data:{updateId:"../bad"}},fallback],
 [{data:{url:"./admin-dashboard.html"}},fallback],
 [{data:{url:"./member-badges.html"}},fallback],
 [{data:{url:"./supporter-account.html"}},fallback],
 [{data:{url:"./unknown.html"}},fallback],
 [{data:{url:"./fights.html#ticketCentre"}},base+"fights.html#ticketCentre"],
 [{data:{url:"./updates.html?update=abc&update=def"}},fallback],
 [{data:{url:"./updates.html?update=abc&next=admin"}},fallback],
 [{data:{url:"./merch.html?unknown=1"}},fallback],
 [{data:{url:"./gallery.html#bad%20hash"}},fallback],
 [{data:{url:"./sponsorship-application.html"}},base+"sponsorship-application.html"],
 [{},fallback]
])assert.equal(ctx.resolveNotificationTarget(payload,base),expected);
const handlers={},events=[],notifications=[];let background,windows=[];
const self={registration:{scope:base,showNotification:async(title,options)=>notifications.push({title,options})},addEventListener:(name,handler)=>handlers[name]=handler};
const clients={matchAll:async()=>windows,openWindow:async url=>events.push(["open",url])};
vm.runInNewContext(worker,{URL,self,clients,importScripts(){},firebase:{initializeApp(){},messaging:()=>({onBackgroundMessage:f=>background=f})},console:{log(){},warn(){}}});
await background({data:{updateId:"abc",title:"Synthetic"}});
assert.equal(notifications[0].options.data.url,fallback+"?update=abc");
const click=async data=>{let pending;handlers.notificationclick({notification:{data,close:()=>events.push(["close"])},waitUntil:p=>pending=p});await pending};
await click({FCM_MSG:{data:{updateId:"abc"}}});assert.deepEqual(events.at(-1),["open",fallback+"?update=abc"]);
windows=[{navigate:async url=>{events.push(["navigate",url]);return {focus:async()=>events.push(["focus"])}}}];
await click({url:"./fights.html"});assert.deepEqual(events.slice(-2),[["navigate",base+"fights.html"],["focus"]]);
windows=[{navigate:async()=>null}];await click({url:"https://evil.invalid/"});assert.deepEqual(events.at(-1),["open",fallback]);
assert.match(foreground,/url:resolveNotificationTarget\(payload,window.location.href\)/);
assert.match(foreground,/targetURL:resolveNotificationTarget\(payload,window.location.href\)/);
assert.match(home,/url.origin===window.location.origin/);
const banner=home.match(/\/\/ WOLFPACK NOTIFICATION BANNER START([\s\S]*?)\/\/ WOLFPACK NOTIFICATION BANNER END/)?.[1];assert.ok(banner);
const ui={},listeners={},location={href:base+"home.html",origin:new URL(base).origin};
const document={activeElement:null,getElementById:id=>ui[id]??=( {hidden:true,textContent:"",contains:()=>false,addEventListener:(name,fn)=>{ui[id][name]=fn}} )};
const window={location,addEventListener:(name,fn)=>listeners[name]=fn};
vm.runInNewContext(banner,{window,document,URL});
for(const [raw,expected] of [["./admin-dashboard.html","./updates.html"],["./updates.html?update=abc",fallback+"?update=abc"],["./fights.html#ticketCentre",base+"fights.html#ticketCentre"],["./updates.html?update=abc&update=def","./updates.html"]]){location.href=base+"home.html";listeners.teamWolfpackForegroundNotification({detail:{targetURL:raw}});ui.teamWolfpackPushView.click();assert.equal(location.href,expected)}
console.log("PASS: public destination allowlist, private and admin route rejection, duplicate query rejection, notification target parity, direct update IDs, legacy nested payloads, same-origin routing, unsafe URL fallback, background data payload, existing-window and new-window navigation, foreground wiring. No notifications sent or Firebase access.");
