import {PACKAGES} from "./ledger.mjs";
const $=id=>document.getElementById(id);
const records=Object.entries(PACKAGES).map(([packageId,p],i)=>({id:"SYN-"+String(i+1).padStart(2,"0"),name:"Synthetic "+p.name,programme:p.type,packageId,packageName:p.name,status:["approved","new","in_progress","declined"][i%4]}));
const labels={business:"Business sponsors",personal:"Individual supporters",creator:"Content creators",brand:"Brand partners"};
let active=false,selected=null;
const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
function tile(label,count){const el=node("div","");el.className="tile";el.append(node("strong",String(count)),node("span",label));return el}
function field(label,value){const el=node("div","");el.append(node("small",label),node("span",String(value??"Not recorded")));return el}
function detail(row){
 selected=row?.id??null;$("details").replaceChildren();$("note").textContent="";
 $("selection").textContent=row?row.name:"Select an application to view its workflow.";
 if(!row)return;
 const approved=row.status==="approved";
 for(const [label,value] of [["Reference",row.id],["Programme",labels[row.programme]],["Package",row.packageName],["Application status",row.status.replaceAll("_"," ")],["Agreement",approved?"Signed (fixture)":"Not prepared"],["Applicant tracking",approved?"Linked (fixture)":"Not linked"],["Financial status",approved?"Awaiting review (fixture)":"No records"],["Recognition",approved?"Eligibility review (fixture)":"Not issued"],["Renewal",approved?"Not due (fixture)":"Not applicable"],["Audit","Preview only"]])$("details").append(field(label,value));
 $("note").textContent="Read-only demonstration. Workflow actions will be connected in later stages.";
}
function render(){
 if(!active)return;
 const q=$("search").value.trim().toLowerCase(),programme=$("programme").value,status=$("status").value;
 const filtered=records.filter(r=>(programme==="all"||r.programme===programme)&&(status==="all"||r.status===status)&&[r.name,r.id,r.packageName].some(v=>v.toLowerCase().includes(q)));
 if(!filtered.some(r=>r.id===selected))detail(null);
 $("stats").replaceChildren(...Object.entries(labels).map(([k,v])=>tile(v,records.filter(r=>r.programme===k).length)));
 $("result").textContent=filtered.length+" of "+records.length+" synthetic applications";
 $("records").replaceChildren(...filtered.map(r=>{const b=node("button","");b.className="record";b.setAttribute("aria-pressed",String(r.id===selected));const l=node("div",r.name);l.append(node("span",r.id+" • "+r.packageName));const pill=node("strong",r.status.replaceAll("_"," "));pill.className="pill";b.append(l,pill);b.addEventListener("click",()=>{detail(r);render()});return b}));
}
$("enter").addEventListener("click",()=>{active=true;$("dashboard").hidden=false;$("enter").hidden=true;$("exit").hidden=false;render()});
$("exit").addEventListener("click",()=>{active=false;detail(null);$("records").replaceChildren();$("stats").replaceChildren();$("result").textContent="";$("search").value="";$("programme").value="all";$("status").value="all";$("dashboard").hidden=true;$("enter").hidden=false;$("exit").hidden=true;$("enter").focus()});
for(const id of ["search","programme","status"])$(id).addEventListener(id==="search"?"input":"change",render);
