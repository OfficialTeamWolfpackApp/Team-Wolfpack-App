import {mountReview} from "./partnership-review.mjs";
// Read-only UI projection. Server, not the chosen view, authorizes every request.
const modes={owner:{list:"tracking/list",details:["account/detail","account/history","profile/badge"]},admin:{list:"dashboard/list",details:["dashboard/detail","finance/summary","recognition/private","terms/list"]}};
const value=v=>typeof v==="string"?v.slice(0,250):v==null?"Not recorded":String(v);
const money=v=>Number.isSafeInteger(v)?new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP"}).format(v/100):"Not recorded";
const key=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(v);
const show=v=>value(v).replaceAll("_"," ");
export function createDashboardReader(client){
 let epoch=0,mode=null,ids=new Set(),next=null;
 function clear(){epoch++;mode=null;ids.clear();next=null;client.clear()}
 async function list(view,before=null){
  if(!Object.hasOwn(modes,view)||before!==null&&(view!=="admin"||mode!==view||before!==next))throw Error("INVALID_VIEW");
  const g=++epoch;mode=view;ids.clear();next=null;client.clear();
  const data=await client.call(modes[view].list,before?{before}:{});
  if(g!==epoch)throw Error("SESSION_CHANGED");
  const rows=view==="admin"?data.items:data;
  if(!Array.isArray(rows)||rows.length>50)throw Error("INVALID_RESPONSE");
  const result=rows.map(r=>{const id=view==="admin"?r.id:r.applicationReference;if(!key(id)||ids.has(id))throw Error("INVALID_RESPONSE");ids.add(id);return {id,label:[view==="admin"?value(r.name):null,value(r.packageName),show(r.status)].filter(Boolean).join(" • ")}});
  next=view==="admin"&&key(data.nextBefore)?data.nextBefore:null;
  return {rows:result,next};
 }
 async function detail(id,route){
  if(!mode||!ids.has(id)||!modes[mode].details.includes(route))throw Error("INVALID_SELECTION");
  const g=++epoch;client.clear();const d=await client.call(route,{applicationId:id});if(g!==epoch)throw Error("SESSION_CHANGED");
  if(!d)return [["Status","No record available"]];
  switch(route){
   case "account/detail":return [["Package",value(d.packageName)],["Status",show(d.status)],["Recognition record",show(d.recognitionRecordStatus)],["Renewal",show(d.renewalStatus)]];
   case "account/history":return (d.terms||[]).slice(0,21).flatMap(t=>[["Annual term",value(t.packageName)+" • "+value(t.start)+" – "+value(t.end)],["Status",show(t.status)],["Renewal",show(t.renewalStatus)],["Current badge",t.badge?value(t.badge.packageName):"Not eligible"]]);
   case "profile/badge":return [["Package",value(d.packageName)],["Badge",value(d.badgeId)],["Valid until",value(d.validUntil)]];
   case "dashboard/detail":return [["Applicant",value(d.name)],["Package",value(d.packageName)],["Application",show(d.status)],["Agreement",show(d.agreement?.status)],["Account link",show(d.tracking?.state)],["Recognition",show(d.recognition?.status)],["Renewal",show(d.renewal?.status)]];
   case "finance/summary":return [["Agreed cash",money(d.cashAgreed)],["Verified net received",money(d.received)],["Outstanding",money(d.outstanding)],["In-kind value",money(d.inKindAgreed)],["Pending records",value(d.pending)]];
   case "recognition/private":return [["Certificate",value(d.certificateTitle)],["Package",value(d.packageName)],["Reference",value(d.certificateReference)],["Status",show(d.status)],["Valid until",value(d.validUntil)],["Public consent",d.publicConsent===true?"Recorded":"Not recorded"]];
   case "terms/list":return d.slice(0,21).flatMap(t=>[["Annual term",value(t.packageName)+" • "+value(t.start)+" – "+value(t.end)],["Status",show(t.status)],["Renewal",show(t.renewal?.status)]]);
  }
 }
 return Object.freeze({list,detail,clear});
}
export function mountDashboard(root,client){
 const reader=createDashboardReader(client),$=id=>root.querySelector("#"+id),status=t=>$("dashboardStatus").textContent=t;
 const reviewContainer=document.createElement("div");root.append(reviewContainer);const review=mountReview(reviewContainer,client,status);
 let generation=0,view=null,next=null;
 function reset(){generation++;review.clear();reader.clear();view=null;next=null;$("dashboardRecords").replaceChildren();$("dashboardDetails").replaceChildren();$("dashboardNext").disabled=true;status("");}
 function renderDetails(rows){$("dashboardDetails").replaceChildren(...rows.map(([label,v])=>{const p=document.createElement("p");const b=document.createElement("strong");b.textContent=label+": ";p.append(b,document.createTextNode(v));return p}));}
 async function list(mode,before=null){review.clear();const g=++generation;view=mode;next=null;$("dashboardRecords").replaceChildren();$("dashboardDetails").replaceChildren();$("dashboardNext").disabled=true;status("Checking access…");try{const r=await reader.list(mode,before);if(g!==generation)return;next=r.next;$("dashboardNext").disabled=!next;status(r.rows.length?"Choose an application.":"No linked records.");for(const row of r.rows){const b=document.createElement("button");b.textContent=row.label;b.addEventListener("click",()=>select(row.id,mode));$("dashboardRecords").append(b)}}catch(e){if(g===generation)status(e.code==="CLIENT_DISABLED"?"PASS: access remains closed. No API request made.":"Access unavailable. No records displayed.")}}
 function select(id,mode){review.clear();generation++;$("dashboardDetails").replaceChildren();for(const route of modes[mode].details){const b=document.createElement("button");b.textContent=({"account/detail":"Overview","account/history":"Annual history","profile/badge":"My badge","dashboard/detail":"Application overview","finance/summary":"Financial summary","recognition/private":"Certificate","terms/list":"Annual terms"})[route];b.addEventListener("click",async()=>{review.clear();const g=++generation;status("Checking access…");try{const rows=await reader.detail(id,route);if(g===generation){renderDetails(rows);status("Record loaded.")}}catch{if(g===generation){$("dashboardDetails").replaceChildren();status("Access unavailable. Select the application again.")}}});$("dashboardDetails").append(b)}if(mode==="admin"){const b=document.createElement("button");b.textContent="Review application";b.addEventListener("click",()=>{generation++;review.open(id)});$("dashboardDetails").append(b)}}
 $("dashboardOwner").addEventListener("click",()=>list("owner"));$("dashboardAdmin").addEventListener("click",()=>list("admin"));$("dashboardNext").addEventListener("click",()=>{if(next)list(view,next)});
 return {clear:reset};
}
