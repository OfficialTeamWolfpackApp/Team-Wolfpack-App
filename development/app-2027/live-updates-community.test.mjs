import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const html=await readFile(resolve(process.argv[2]||".","updates.html"),"utf8");
const logic=html.match(/\/\/ WOLFPACK COMMUNITY CONTROLS START([\s\S]*?)\/\/ WOLFPACK COMMUNITY CONTROLS END/)?.[1];
assert.ok(logic);new vm.Script(logic);
if(process.argv.includes("--static")){console.log("PASS: community controls syntax.");process.exit(0)}
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
const setup=`const owner={uid:"SyntheticOwner123",displayName:"Test Supporter",getIdToken:async()=>""};
let currentUser=owner,auth={currentUser:owner},verified=true;
const database={},communityUnsubscribers=[],listeners={},writes=[],store=new Map();
const localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
const ref=(_,p)=>p,onValue=(p,ok,err)=>{listeners[p]={ok,err};return()=>{}},reload=async()=>{},getIdTokenResult=async()=>({claims:{email_verified:verified}}),isAdmin=()=>false;
const supporterAvatarUrl=async()=>null,serverTimestamp=()=>123,push=p=>p+"/new",set=async(p,v)=>writes.push({p,v}),remove=async p=>writes.push({p,remove:true});
function element(tag,cls,txt){const node=document.createElement(tag);if(cls)node.className=cls;if(txt!==undefined)node.textContent=txt;return node;}
window.setVerified=v=>verified=v;window.writes=writes;
window.emit=(p,v)=>listeners[p].ok({val:()=>v});
window.fail=p=>listeners[p].err({code:"permission_denied"});
window.signedOut=()=>{currentUser=null;auth.currentUser=null;document.querySelector("#updatesFeed").replaceChildren();mount()};
function mount(){const card=element("article","update-card");document.querySelector("#updatesFeed").append(card);attachCommunity(card,{id:"fixture"})}
`;
try{
 for(const width of [1280,375,320]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,"<script>"+setup+logic+"\nmount();</script></body>"));
  const card=page.locator(".update-card"),like=card.locator(".community-actions button").first(),comments=card.locator(".community-actions button").nth(1);
  assert.ok(await like.isDisabled());assert.match(await like.textContent(),/Loading/);
  await page.evaluate(()=>{emit("updateLikes/fixture",{other:true,ignored:false});emit("updateComments/fixture",{})});
  assert.match(await like.textContent(),/1 Likes/);
  await comments.click();assert.equal(await comments.getAttribute("aria-expanded"),"true");
  const draft=card.getByRole("textbox",{name:"Write a comment"});
  await draft.fill("Draft remains");
  await page.evaluate(()=>emit("updateComments/fixture",{a:{uid:"AnotherSupporter123",name:"Other",message:"<b>New message</b>",createdAt:2},b:{uid:"SyntheticOwner123",name:"Owner",message:"Mine",createdAt:1}}));
  assert.equal(await draft.inputValue(),"Draft remains");
  assert.equal(await card.locator(".community-delete").count(),1);
  assert.equal(await card.locator(".community-comment").last().locator("p").textContent(),"<b>New message</b>");
  await comments.click();await comments.click();assert.equal(await draft.inputValue(),"Draft remains");
  await page.evaluate(()=>window.setVerified(false));await like.click();
  await card.getByRole("status").waitFor();assert.equal(await page.evaluate(()=>window.writes.length),0);
  await page.evaluate(()=>window.setVerified(true));await like.click();
  await page.waitForFunction(()=>window.writes.length===1);assert.equal(await like.getAttribute("aria-pressed"),"true");assert.ok(await like.isDisabled());
  await card.getByRole("button",{name:"POST COMMENT"}).click();
  await page.waitForFunction(()=>window.writes.length===2);assert.equal(await draft.inputValue(),"");
  await draft.fill("second");await card.getByRole("button",{name:"POST COMMENT"}).click();assert.equal(await page.evaluate(()=>window.writes.length),2);
  await page.evaluate(()=>fail("updateLikes/fixture"));assert.match(await like.textContent(),/unavailable/);assert.ok(await like.isDisabled());
  await page.evaluate(()=>window.signedOut());await page.evaluate(()=>{emit("updateLikes/fixture",{});emit("updateComments/fixture",{})});
  await comments.click();assert.equal(await card.locator("form").count(),0);assert.equal(await card.locator('a[href="supporter-account.html"]').count(),1);
  await page.close();
 }
 console.log("PASS: likes/comments loading and error states, verified-user mock writes, one-like gate, comment draft retention, cooldown, owner delete visibility, safe text and signed-out controls at 1280/375/320. No Firebase writes.");
}finally{await browser.close()}
