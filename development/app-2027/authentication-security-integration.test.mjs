import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import vm from "node:vm";
const root=resolve(process.argv[2]||".");
const read=name=>readFile(resolve(root,name),"utf8");
const names=["supporter-account.html","supporter-profile.html","admin-login.html","admin-dashboard.html","welcome-to-pack.html","service-worker.js","admin-fights.html","admin-notifications.html","notifications.js","home.html","fights.html","updates.html","member-badges.html","sponsorship-apply.html"];
const pages=Object.fromEntries(await Promise.all(names.map(async name=>[name,await read(name)])));
for(const [name,source] of Object.entries(pages)){
 const projects=[...source.matchAll(/projectId\s*:\s*["']([^"']+)["']/g)].map(m=>m[1]);assert.ok(projects.length&&projects.every(p=>p==="team-wolfpack-app"),name+" project");
 const sdk=[...source.matchAll(/https:\/\/www\.gstatic\.com\/firebasejs\/([^/]+)\//g)].map(m=>m[1]);assert.ok(sdk.length&&sdk.every(v=>v==="12.2.1"),name+" SDK");
 assert.doesNotMatch(source,/-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/);
}
const admins=names.filter(n=>["admin-login.html","admin-dashboard.html","admin-fights.html","admin-notifications.html"].includes(n));
const lists=admins.map(n=>{const match=pages[n].match(/const ADMINS\s*=\s*(\{[\s\S]*?\});/);assert.ok(match,n);return Object.keys(vm.runInNewContext("("+match[1]+")")).sort().join(",")});
assert.equal(new Set(lists).size,1);assert.equal(lists[0].split(",").length,2);
assert.match(pages["sponsorship-apply.html"],/const LIVE_SUBMISSIONS_ENABLED=false;/);assert.match(pages["sponsorship-apply.html"],/const SUBMISSION_URL='';/);
const source=pages["supporter-account.html"];
const extract=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,start);return source.slice(a,b)};
const media=extract("/* V49 PROFILE MEDIA SESSION START */","/* V49 PROFILE MEDIA SESSION END */");
const membership=extract("const officialClaimSyncs = new Map();","async function watchOfficialAccountLinks(user)");
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
const cls=()=>({toggle(){},remove(){}}),el=()=>({value:"",disabled:false,classList:cls(),click(){},removeAttribute(){}});
const elements={},calls=[],messages=[],auth={currentUser:null},file={type:"image/png",size:100};
const user={uid:"fixture-owner",emailVerified:true,getIdTokenResult:async()=>({claims:{officialMember:true}})},different={uid:"fixture-other",emailVerified:true},newSession={...user};
let classify=async()=>false,identity=async()=>"mrs-wolfie",encode=cb=>cb({size:50}),upload=async path=>{calls.push(["upload",path])},remove=async path=>{calls.push(["delete",path])},photo=async()=> "https://fixture.invalid/photo";
const ctx=vm.createContext({auth,$:id=>elements[id]??=el(),OFFICIAL_PROFILE_LINKS:{},storage:{},storageRef:(_,p)=>p,getDownloadURL:()=>photo(),message:s=>messages.push(s),showOfficialPhoto(){},isOfficialTeamAccount:u=>classify(u),findOfficialIdentity:u=>identity(u),createImageBitmap:async()=>({width:100,height:100,close(){}}),document:{createElement:()=>({getContext:()=>({drawImage(){}}),toBlob:cb=>encode(cb)})},uploadBytes:path=>upload(path),deleteObject:path=>remove(path),loadOfficialBanner:async()=>{},confirm:()=>true,console});
vm.runInContext(media,ctx);
const get=id=>ctx.$(id),choose=kind=>get(kind==="avatar"?"uploadAvatar":"uploadOfficialBanner").onclick(),change=kind=>get(kind==="avatar"?"avatarFile":"officialBannerFile").onchange({target:{files:[file],value:"fixture"}});
auth.currentUser=user;choose("avatar");auth.currentUser=different;await change("avatar");assert.equal(calls.length,0,"file chooser owner switch");
auth.currentUser=user;choose("avatar");const encoding=deferred();encode=cb=>{encoding.resolve(cb)};const staleUpload=change("avatar");const complete=await encoding.promise;auth.currentUser=newSession;complete({size:50});await staleUpload;assert.equal(calls.length,0,"same UID new session during encoding");
encode=cb=>cb({size:50});auth.currentUser=user;choose("avatar");await change("avatar");assert.deepEqual(calls,[["upload","supporter-avatars/fixture-owner/profile.webp"]]);assert.match(messages.at(-1),/saved successfully/);
auth.currentUser=user;const hold=deferred();classify=()=>hold.promise;const staleDelete=get("removeAvatar").onclick();auth.currentUser=different;hold.resolve(false);await staleDelete;assert.equal(calls.length,1,"stale delete rejected");
classify=async()=>false;auth.currentUser=user;await get("removeAvatar").onclick();assert.deepEqual(calls.at(-1),["delete","supporter-avatars/fixture-owner/profile.webp"]);
ctx.OFFICIAL_PROFILE_LINKS[user.uid]={key:"mrs-wolfie"};auth.currentUser=user;choose("banner");const bannerHold=deferred();encode=cb=>bannerHold.resolve(cb);const pendingBanner=change("banner");const finishBanner=await bannerHold.promise;auth.currentUser=different;finishBanner({size:50});await pendingBanner;assert.equal(calls.length,2,"stale banner rejected");
encode=cb=>cb({size:50});auth.currentUser=user;choose("banner");await change("banner");assert.deepEqual(calls.at(-1),["upload","official-member-banners/fixture-owner/banner.webp"]);
auth.currentUser=user;const lateRead=deferred();photo=()=>lateRead.promise;const oldRead=ctx.loadAvatar(user);auth.currentUser=different;lateRead.resolve("https://fixture.invalid/stale");await oldRead;assert.notEqual(get("avatarImage").src,"https://fixture.invalid/stale");
photo=async()=>"https://fixture.invalid/new";classify=async()=>false;auth.currentUser=user;choose("avatar");const writeHold=deferred();upload=async path=>{calls.push(["upload",path]);await writeHold.promise};const lateWrite=change("avatar");while(calls.length<4)await Promise.resolve();const messageCount=messages.length;auth.currentUser=different;writeHold.resolve();await lateWrite;assert.equal(messages.length,messageCount,"stale upload completion message");
{
 const auth={currentUser:null},sent=[],hold=deferred(),claims={officialMember:false,officialMemberSlug:null};
 const old={uid:"same",emailVerified:true,getIdToken:()=>hold.promise,getIdTokenResult:async()=>({claims})};
 const fresh={...old,getIdToken:async()=>"synthetic"};
 const ctx=vm.createContext({auth,OFFICIAL_CLAIM_SYNC_URL:"fixture",OFFICIAL_MEMBER_DETAILS:{"mrs-wolfie":{}},fetch:async(url,o)=>{sent.push(o);return {ok:true,json:async()=>({success:true,officialMember:false,officialMemberSlug:null})}},console});
 vm.runInContext(membership,ctx);auth.currentUser=old;const pending=ctx.findOfficialIdentity(old);auth.currentUser=fresh;hold.resolve("old");
 await assert.rejects(pending,/Account changed/);assert.equal(sent.length,0);assert.equal(await ctx.findOfficialIdentity(fresh),null);assert.equal(sent.length,1);
 fresh.emailVerified=false;assert.equal(await ctx.findOfficialIdentity(fresh),null);assert.equal(sent.length,1);
}
console.log("PASS: common Firebase project and SDK across 14 runtime files, matching admin allowlists, disabled enquiry submission, stale file picker and same-UID replacement session, avatar/banner/remove guards, stale result suppression, official claim sync session isolation. All tokens, records and requests synthetic.");
