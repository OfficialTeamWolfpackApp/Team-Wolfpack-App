import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import vm from "node:vm";
const root=resolve(process.argv[2]||".");
const [html,publicHtml]=await Promise.all(["supporter-account.html","supporter-profile.html"].map(n=>readFile(resolve(root,n),"utf8")));
const code=html.match(/\/\* V48 PUBLIC PROFILE PRIVACY START \*\/([\s\S]*?)\/\* V48 PUBLIC PROFILE PRIVACY END \*\//)?.[1];
const activity=publicHtml.match(/\/\* V48 PUBLIC ACTIVITY SCOPE START \*\/([\s\S]*?)\/\* V48 PUBLIC ACTIVITY SCOPE END \*\//)?.[1];assert.ok(code&&activity);
const elements=new Map(),calls=[],status={textContent:""};
function element(id){if(!elements.has(id)){const classes=new Set();elements.set(id,{value:"",textContent:"",disabled:false,classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},addEventListener(){},focus(){}})}return elements.get(id)}
const user={uid:"fixture-a",emailVerified:true,displayName:"Fixture"},other={...user,uid:"fixture-b"},auth={currentUser:user};
let data={location:"Town",bio:"Biography",facebook:"https://www.facebook.com/profile",manager:true,email:"PRIVATE_EMAIL"},official=false,read=async()=>({val:()=>data});
const ctx={auth,URL,$:element,db:{},currentSavedName:"Fixture",message:s=>status.textContent=s,isOfficialTeamAccount:async()=>official,ref:(_,path)=>path,get:()=>read(),update:async(path,patch)=>{calls.push([path,patch]);for(const [key,value] of Object.entries(patch)){if(value===null)delete data[key];else data[key]=value}},syncPublicProfile:async()=>{},renderOfficialPersonalDetails:()=>{}};
vm.createContext(ctx);vm.runInContext(code+"\n"+activity,ctx);
const open=()=>element("editMyProfile").onclick(),save=()=>element("editMyProfileForm").onsubmit({preventDefault(){}});
assert.equal(ctx.normalizeProfileSocialLink("facebook","https://www.facebook.com/profile"),"https://www.facebook.com/profile");
for(const link of ["https://user:pass@www.facebook.com/profile","https://www.facebook.com.evil.invalid/","http://www.facebook.com/","https://www.facebook.com:444/","javascript:alert(1)","https://www.face\nbook.com/"])assert.equal(ctx.normalizeProfileSocialLink("facebook",link),"",link);
assert.equal(ctx.normalizeProfileSocialLink("youtube","https://youtu.be/example"),"https://youtu.be/example");
assert.deepEqual(Array.from(ctx.publicActivityUpdateIds({visible:{published:true},legacy:{},hidden:{published:false},invalid:null})),["visible","legacy"]);
await open();assert.equal(element("saveMyProfile").disabled,false);assert.match(element("publicDetailsDraftStatus").textContent,/3 of 6/);
element("clearOptionalPublicDetails").onclick();assert.equal(calls.length,0);assert.match(element("publicDetailsDraftStatus").textContent,/0 of 6/);element("cancelMyProfile").onclick();assert.equal(calls.length,0);
await open();assert.equal(element("newProfileLocation").value,"Town");
element("newProfileFacebook").value="https://bad.invalid/";await save();assert.equal(calls.length,0);assert.match(status.textContent,/public HTTPS facebook/);
element("clearOptionalPublicDetails").onclick();await save();assert.equal(calls.length,1);assert.equal(calls[0][0],"publicSupporterProfiles/fixture-a");assert.deepEqual(JSON.parse(JSON.stringify(calls[0][1])),{location:null,bio:null,facebook:null});assert.equal(data.manager,true);assert.equal(data.email,"PRIVATE_EMAIL");
read=async()=>{throw Error("unavailable")};await open();assert.equal(element("saveMyProfile").disabled,true);await save();assert.equal(calls.length,1);
let re,started;const startedRead=new Promise(r=>started=r);read=()=>new Promise(r=>{re=r;started()});const pending=open();await startedRead;ctx.resetProfileEditor();re({val:()=>({bio:"STALE"})});await pending;assert.equal(element("newProfileBio").value,"");assert.equal(element("saveMyProfile").disabled,true);
read=async()=>({val:()=>({bio:"Old",manager:true})});official=true;await open();element("newProfileBio").value="Updated";await save();assert.equal(calls.at(-1)[0],"officialMemberPersonalProfiles/fixture-a");assert.deepEqual(JSON.parse(JSON.stringify(calls.at(-1)[1])),{bio:"Updated"});
assert.match(html,/resetProfileEditor\(\);\n \$\("editMyProfileForm"\)/);assert.match(publicHtml,/url\.username\|\|url\.password\|\|url\.port/);
const officials=["mr-wolfie.html","mrs-wolfie.html","greig-sloan.html","bry-kelly.html","billy-burton.html","kelly-mcsporran.html","richard-davies.html"];
for(const name of officials){const h=await readFile(resolve(root,name),"utf8");assert.match(h,/url\.protocol !== 'https:' \|\| url\.username \|\| url\.password \|\| url\.port/,name)}
console.log("PASS: optional detail draft removal, load-failure guard, changed-field-only patch, safe social URLs, public activity scope, official identity separation and cancellation. Synthetic fixtures.");
if(process.argv.includes("--static"))process.exit(0);
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({headless:true,...(process.env.WOLFPACK_CHROMIUM?{executablePath:process.env.WOLFPACK_CHROMIUM}:{})});
try{
 for(const width of [320,375,700,1280]){
  const page=await browser.newPage({viewport:{width,height:820}});await page.route("**/*",r=>r.abort());
  const mock='const $=id=>document.getElementById(id),auth={currentUser:{uid:"fixture",emailVerified:true,displayName:"Fixture"}},db={};let currentSavedName="Fixture";const message=()=>{},isOfficialTeamAccount=async()=>false,ref=(_,p)=>p,get=async()=>({val:()=>({location:"Town",bio:"Biography"})});';
  await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<\/body>/i,()=>'<script>'+mock+code+'</script></body>'));
  await page.evaluate(()=>{document.getElementById("profilePanel").classList.remove("hidden");document.getElementById("authPanel").classList.add("hidden")});
  await page.locator("#editMyProfile").click();await page.locator("#clearOptionalPublicDetails").waitFor({state:"visible"});assert.match(await page.locator("#publicDetailsDraftStatus").textContent(),/2 of 6/);
  await page.locator("#clearOptionalPublicDetails").click();assert.equal(await page.locator("#newProfileBio").inputValue(),"");assert.match(await page.locator("#publicDetailsDraftStatus").textContent(),/0 of 6/);
  const b=await page.locator("#clearOptionalPublicDetails").boundingBox();assert.ok(b&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1);
  await page.locator("#cancelMyProfile").click();await page.locator("#editMyProfile").click();await page.locator("#clearOptionalPublicDetails").waitFor({state:"visible"});assert.equal(await page.locator("#newProfileBio").inputValue(),"Biography");
  await page.close();
 }
 console.log("PASS: public details draft preview, clear and cancel behaviour at 320/375/700/1280. No real profile updates.");
}finally{await browser.close()}
