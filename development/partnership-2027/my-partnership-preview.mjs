// Deliberately local-only synthetic transport; no actual account credentials.
const $=id=>document.getElementById(id);
let account=null,generation=0,selection=0,controller=null,selected=null;
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
const readable=v=>typeof v==="string"?v.replaceAll("_"," "):"Not recorded";
function clearDetail(){$("selected").textContent="Select your application.";$("details").replaceChildren();selected=null}
function clear(){$("records").replaceChildren();clearDetail();$("feedback").textContent=""}
async function call(route,body,signal){
 if(location.hostname!=="127.0.0.1"||location.protocol!=="http:"||!account)throw Error("Local preview only");
 const res=await fetch("/api/v1/"+route,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+account,"X-Firebase-AppCheck":"synthetic-preview"},body:JSON.stringify(body),signal,cache:"no-store",credentials:"omit",redirect:"error"});
 const result=await res.json();if(!res.ok||result.success!==true)throw Error("Access unavailable");return result.data;
}
function row(label,value){const n=el("div","");n.className="tile";n.append(el("small",label),el("strong",value));return n}
async function showDetail(id){
 const seq=++selection,g=generation;selected=id;$("details").replaceChildren();$("selected").textContent="Loading…";
 for(const b of $("records").children)b.setAttribute("aria-pressed",String(b.dataset.id===id));
 try{const d=await call("account/detail",{applicationId:id},controller.signal);if(g!==generation||seq!==selection)return;
 $("selected").textContent=d.packageName+" • "+d.applicationReference;
 $("details").append(row("Programme",readable(d.programme)),row("Application & agreement status",readable(d.status)),row("Recognition record",readable(d.recognitionRecordStatus)),row("Renewal status",readable(d.renewalStatus)));
 }catch{if(g===generation&&seq===selection){clearDetail();$("feedback").textContent="This application is no longer available. Refresh your list."}}
}
async function load(){
 if(!account)return;
 controller?.abort();controller=new AbortController();const g=++generation;selection++;clear();$("feedback").textContent="Loading your applications…";
 try{const data=await call("tracking/list",{},controller.signal);if(g!==generation)return;
 $("feedback").textContent=data.length?data.length+" linked application(s)":"No linked applications.";
 for(const d of data){const b=el("button",d.packageName+" • "+readable(d.status));b.className="record";b.dataset.id=d.applicationReference;b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>showDetail(d.applicationReference));$("records").append(b)}
 }catch{if(g===generation){clear();$("feedback").textContent="Account access unavailable."}}
}
$("enter").addEventListener("click",()=>{account=$("account").value;$("login").hidden=true;$("exit").hidden=false;$("area").hidden=false;load()});
$("refresh").addEventListener("click",load);
$("exit").addEventListener("click",()=>{generation++;selection++;controller?.abort();account=null;clear();$("area").hidden=true;$("exit").hidden=true;$("login").hidden=false;$("enter").focus()});
