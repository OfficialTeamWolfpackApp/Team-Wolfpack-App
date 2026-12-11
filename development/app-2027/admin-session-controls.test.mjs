import assert from "node:assert/strict";
import vm from "node:vm";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
const root=process.argv[2]||".";
const read=name=>readFile(resolve(root,name),"utf8");
const marker=(s,name)=>{const a=s.indexOf("/* V48 "+name+" START */"),b=s.indexOf("/* V48 "+name+" END */");assert.ok(a>=0&&b>a,name);return s.slice(a,b)};
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
const el=()=>({hidden:false,disabled:false,value:"",checked:false,textContent:"",style:{},classList:{values:new Set(),add(x){this.values.add(x)},remove(x){this.values.delete(x)},contains(x){return this.values.has(x)}},addEventListener(name,fn){this[name]=fn},replaceChildren(){this.cleared=true}});
function fixture(){const nodes={},auth={currentUser:null},routes=[],events={};const ctx=vm.createContext({console,auth,ADMINS:{a:"Admin A",b:"Admin B"},document:{getElementById:id=>nodes[id]??=el()},window:{location:{replace:x=>routes.push(x)},addEventListener:(n,fn)=>events[n]=fn,confirm:()=>true},onAuthStateChanged:(a,fn)=>events.auth=fn,signOut:async a=>{a.currentUser=null},showMessage(){}});return {ctx,nodes,auth,routes,events}}
const login=await read("admin-login.html"),dash=await read("admin-dashboard.html"),notifications=await read("admin-notifications.html"),fights=await read("admin-fights.html");
for(const html of [login,dash,notifications,fights])for(const m of html.matchAll(/<script\b[^>]*type=["']module["'][^>]*>([\s\S]*?)<\/script>/gi)){new vm.Script(m[1].replace(/^\s*import\b[\s\S]*?from\s+["'][^"']+["'];?/gm,""))}
{
 const {ctx,nodes,auth,routes,events}=fixture(),calls=[];
 Object.assign(ctx,{loginButton:el(),loginForm:el(),emailInput:el(),passwordInput:el(),browserLocalPersistence:"local",browserSessionPersistence:"session",setPersistence:async(a,p)=>calls.push(p),signInWithEmailAndPassword:async()=>{const user={uid:"a",getIdToken:async()=>{}};auth.currentUser=user;return {user}}});
 vm.runInContext(marker(login,"ADMIN LOGIN SESSION"),ctx);
 assert.doesNotMatch(login.match(/<input[^>]*id="adminRememberMe"[^>]*>/)[0],/\bchecked\b/);
 auth.currentUser={uid:"member"};await events.auth(auth.currentUser);assert.equal(routes.length,0);assert.equal(ctx.loginButton.disabled,true);
 await nodes.adminSwitchAccount.click();assert.equal(auth.currentUser,null);
 ctx.emailInput.value="test@example.invalid";ctx.passwordInput.value="secret";await ctx.loginForm.submit({preventDefault(){}});assert.deepEqual(calls,["session"]);assert.equal(routes.length,1);assert.equal(ctx.passwordInput.value,"");
 const hold=deferred(),old={uid:"a",getIdToken:()=>hold.promise};auth.currentUser=old;const pending=events.auth(old);auth.currentUser={uid:"member"};await events.auth(auth.currentUser);hold.resolve();await pending;assert.equal(routes.length,1);
}
{
 const {ctx,nodes,auth,events}=fixture(),started=[];
 Object.assign(ctx,{currentAdmin:null,adminSessionGeneration:0,adminSigningOut:false,systemAdmin:el(),adminName:el(),dashboard:el(),adminBar:el(),status:el(),accessDenied:el(),stopDashboard(){},startDashboard:(u,g)=>started.push([u,g])});
 vm.runInContext(marker(dash,"ADMIN DASHBOARD SESSION"),ctx);
 auth.currentUser={uid:"member"};await events.auth(auth.currentUser);assert.equal(started.length,0);
 const hold=deferred(),old={uid:"a",getIdToken:()=>hold.promise};auth.currentUser=old;const pending=events.auth(old);assert.equal(ctx.dashboard.classList.contains("show"),false);
 const next={uid:"b",getIdToken:async()=>{}};auth.currentUser=next;await events.auth(next);hold.resolve();await pending;assert.equal(started.length,1);assert.equal(started[0][0],next);
 auth.currentUser={uid:"a",getIdToken:async()=>{throw Error("fixture")}};await events.auth(auth.currentUser);assert.equal(ctx.dashboard.classList.contains("show"),false);assert.equal(nodes.retryAdminSession.hidden,false);
}
{
 const {ctx,auth}=fixture(),calls=[],hold=deferred(),owner={uid:"a"},button=el();button.dataset={historyId:"fixture"};auth.currentUser=owner;
 const historyList=el();historyList.contains=()=>true;
 Object.assign(ctx,{currentAdmin:owner,adminSession:1,historyList,getIdToken:()=>hold.promise,DELETE_HISTORY_URL:"fixture",fetch:async(...a)=>{calls.push(a);return {ok:true,json:async()=>({success:true})}},alert(){}});
 vm.runInContext(marker(notifications,"ADMIN HISTORY DELETE"),ctx);
 const event={target:{closest:()=>button}};const pending=historyList.click(event);auth.currentUser={uid:"b"};hold.resolve("fixture");await pending;assert.equal(calls.length,0);
 button.disabled=false;auth.currentUser=owner;await historyList.click(event);assert.equal(calls.length,1);
}
{
 const {ctx,auth,events}=fixture(),listeners=[];let stops=0;
 Object.assign(ctx,{currentUser:null,fightSession:0,fightDraft:0,fightSaving:false,unsubscribeFights:null,fightsCache:{},fightListReady:false,fightListFailed:false,fightList:el(),saveButton:el(),authStatus:el(),adminName:el(),adminBar:el(),managerContent:el(),database:{},ref:()=>({}),onValue:(r,cb)=>{listeners.push(cb);return ()=>stops++},resetForm(){},renderFights(){}});
 vm.runInContext(marker(fights,"FIGHT ADMIN SESSION")+marker(fights,"FIGHT ADMIN LISTENER"),ctx);
 auth.currentUser={uid:"member"};events.auth(auth.currentUser);assert.equal(listeners.length,0);
 auth.currentUser={uid:"a"};events.auth(auth.currentUser);assert.equal(listeners.length,1);listeners[0]({val:()=>({one:{}})});assert.ok(ctx.fightsCache.one);
 auth.currentUser={uid:"b"};events.auth(auth.currentUser);assert.equal(stops,1);listeners[0]({val:()=>({stale:{}})});assert.equal(ctx.fightsCache.stale,undefined);assert.equal(listeners.length,2);
}
console.log("PASS: administrator login, dashboard session lock, notification delete race, authorised fight listener and stale callbacks (synthetic).");
