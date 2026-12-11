import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const root=resolve(process.argv[2]||"."),origin="https://fixture.invalid/";
const read=name=>readFile(resolve(root,name),"utf8");
const paths=["home.html","pack.html","mrs-wolfie.html","fights.html","updates.html","sponsors.html","supporter-account.html","supporter-profile.html","gallery.html","merch.html","sponsorship-application.html","sponsorship-packages.html","supporter-packages.html","creator-packages.html","brand-partner-packages.html","sponsorship-apply.html","admin-dashboard.html","admin-login.html","admin-notifications.html","admin-mrs-wolfie-profiles.html","greig-sloan.html"];
const html=Object.fromEntries(await Promise.all(paths.map(async p=>[p,await read(p)])));
const strip=s=>s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
const inject=(s,logic)=>strip(s).replace(/<\/body>/i,()=>"<script>"+logic+"</script></body>");
const fragment=(s,start,end)=>{const a=s.indexOf(start),b=s.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,start);return s.slice(a+start.length,b)};
const categoryPages={"sponsorship-packages.html":"business","supporter-packages.html":"personal","creator-packages.html":"creator","brand-partner-packages.html":"brand"};
const links=s=>[...s.matchAll(/href\s*=\s*["']([^"'<>]+)["']/gi)].map(m=>m[1]);
const packageLinks=s=>[...new Set(links(s).filter(p=>p.startsWith("sponsorship-apply.html?package=")))];
const allPackages=packageLinks(html["sponsorship-application.html"]);
assert.equal(allPackages.length,16);
assert.deepEqual(Object.keys(categoryPages).flatMap(p=>packageLinks(html[p])).sort(),allPackages.slice().sort());
assert.match(html["greig-sloan.html"],/TEAM WOLFPACK • CORNER TEAM/);
assert.match(html["supporter-account.html"],/"greig-sloan":\{page:"greig-sloan.html",fallbackName:"Greig Sloan",fallbackRole:"Corner Team"/);
assert.match(html["pack.html"],/View Greig Sloan corner team profile/);
const adminLinks=[...new Set(links(html["admin-dashboard.html"]).filter(p=>/^(?:\.\/)?admin-[a-z-]+\.html(?:[?#]|$)/.test(p)))];
assert.ok(adminLinks.length>=20);
for(const link of adminLinks){const u=new URL(link,origin),target=await read(u.pathname.slice(1));assert.match(target,/<html\b/i,link);if(u.hash)assert.ok(target.includes('id="'+u.hash.slice(1)+'"')||target.includes("id='"+u.hash.slice(1)+"'"),link)}
assert.match(html["admin-mrs-wolfie-profiles.html"],/href="admin-dashboard.html#admin-mrs-wolfie"/);
assert.match(html["admin-dashboard.html"],/id="admin-mrs-wolfie"/);
const targets=[];
for(const source of [await read("notifications.js"),await read("service-worker.js")]){
 const ctx=vm.createContext({URL});
 vm.runInContext(fragment(source,"// WOLFPACK NOTIFICATION TARGET START","// WOLFPACK NOTIFICATION TARGET END"),ctx);
 targets.push(ctx.resolveNotificationTarget({data:{updateId:"two"}},origin));
 assert.equal(ctx.resolveNotificationTarget({data:{url:"admin-dashboard.html"}},origin),origin+"updates.html");
 assert.equal(ctx.resolveNotificationTarget({data:{url:"https://outside.invalid/"}},origin),origin+"updates.html");
}
assert.deepEqual(targets,[origin+"updates.html?update=two",origin+"updates.html?update=two"]);
const updates=html["updates.html"],basic=updates.slice(updates.indexOf("function safeText(value)"),updates.indexOf("// WOLFPACK FEED FILTER START"));
const render=fragment(updates,"// WOLFPACK FEED FILTER START","// WOLFPACK FEED FILTER END"),controls=fragment(updates,"// WOLFPACK FEED CONTROLS START","// WOLFPACK FEED CONTROLS END");
const updateFixture=inject(updates,'const updatesFeed=document.querySelector("#updatesFeed");let allUpdates=[],currentFilter="all",currentSearch="",feedReady=true,feedFailed=false;function clearCommunityListeners(){}function attachCommunity(){}\n'+basic+render+controls+'allUpdates=prepareUpdates({one:{title:"Published one",type:"news"},two:{title:"Published two",type:"fight"},draft:{title:"Private draft",published:false}});renderUpdates();');
const account=html["supporter-account.html"],accountMode=account.slice(account.indexOf("function message(s)"),account.indexOf("// Explicitly linked official identities"));
assert.ok(accountMode.includes('get("mode")'));
const accountFixture=inject(account,'const $=id=>document.getElementById(id),status=$("status"),sessionState={authBusy:false};function clearAuthPasswords(){}\n'+accountMode);
const home=html["home.html"],homeAuth=home.slice(home.indexOf("onAuthStateChanged(memberAuth,async user=>"),home.indexOf(' title.textContent="🐺 WELCOME BACK!"',home.indexOf("onAuthStateChanged(memberAuth,async user=>")));
assert.ok(homeAuth.includes("mode=register"));
const homeFixture=inject(home,'const memberAuth={currentUser:null};function onAuthStateChanged(a,fn){fn(null)}\n'+homeAuth+'});');
const enquiry=html["sponsorship-apply.html"];
assert.match(enquiry,/const LIVE_SUBMISSIONS_ENABLED=false;/);assert.match(enquiry,/const SUBMISSION_URL='';/);assert.match(enquiry,/const ENABLED_PROGRAMMES=\[\]/);
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [1280,375]){
  const page=await browser.newPage({viewport:{width,height:820}});
  // Only allow fulfilled fixture navigations; no request is continued to a live host.
  await page.route("**/*",async r=>{const u=new URL(r.request().url()),p=u.pathname.slice(1);if(u.origin!==new URL(origin).origin||!r.request().isNavigationRequest()||!Object.hasOwn(html,p))return r.abort();const body=p==="home.html"?homeFixture:p==="supporter-account.html"?accountFixture:p==="updates.html"?updateFixture:p==="sponsorship-apply.html"?enquiry:strip(html[p]);return r.fulfill({contentType:"text/html",body})});
  const go=p=>page.goto(origin+p);
  const follow=async(sel,path)=>{await Promise.all([page.waitForURL(origin+path),page.locator(sel).first().click()]);assert.equal(page.url(),origin+path)};
  // Navigate every public local homepage shortcut into its actual destination.
  for(const path of ["fights.html","updates.html","pack.html","sponsors.html","supporter-account.html","gallery.html","merch.html","mrs-wolfie.html"]){
   await go("home.html");await follow('#homeQuickAccess a[href="'+path+'"]',path);assert.ok((await page.title()).length>0,path);
  }
  await go("home.html");await follow('#wolfMemberActions a[href="supporter-account.html?entry=1&mode=register"]',"supporter-account.html?entry=1&mode=register");
  assert.ok(await page.locator("#registerForm").isVisible());assert.ok(!(await page.locator("#loginForm").isVisible()));
  await go("home.html");await follow('#wolfMemberActions a[href="supporter-account.html?entry=1"]',"supporter-account.html?entry=1");
  assert.ok(await page.locator("#loginForm").isVisible());assert.ok(!(await page.locator("#registerForm").isVisible()));
  await go("pack.html");await follow('.wolfie-integration-links a[href="mrs-wolfie.html"]',"mrs-wolfie.html");
  await follow('.wolfie-integration-links a[href="sponsorship-application.html"]',"sponsorship-application.html");
  for(const [category,type] of Object.entries(categoryPages)){
   for(const path of packageLinks(html[category])){
    await go("mrs-wolfie.html");await follow('.wolfie-partnership-grid a[href="'+category+'"]',category);
    await follow('a[href="'+path+'"]',path);
    const id=new URL(path,origin).searchParams.get("package");
    await page.waitForFunction(id=>document.querySelector("#packageChoice").value===id,id);
    assert.equal(await page.locator("#type").inputValue(),type);assert.match(await page.locator("#packageReference").textContent(),new RegExp(id));assert.ok(await page.locator("#submitButton").isDisabled());
   }
  }
  await page.goto(targets[0]);assert.equal(await page.locator(".update-title").textContent(),"Published two");
  await follow(".shared-update-back","updates.html");assert.equal(await page.locator(".update-card").count(),2);
  await go("updates.html?update=draft");assert.equal(await page.locator(".update-card").count(),0);assert.match(await page.locator("#updateResults").textContent(),/unavailable/);
  await page.close();
 }
 console.log("PASS: actual local browser navigation across eight home destinations, membership entry routes, Team Wolfie, four partner programmes and all sixteen package deep links, shared announcements, admin destinations and Greig Sloan role consistency. External traffic blocked; no live actions.");
}finally{await browser.close()}
