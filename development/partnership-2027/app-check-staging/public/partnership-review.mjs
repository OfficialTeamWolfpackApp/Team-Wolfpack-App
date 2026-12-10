// Audited review replacement; no direct RTDB operations or delete action.
const statuses=new Set(["new","in_progress","approved","declined","completed"]);
const key=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(v)&&!["__proto__","constructor","prototype"].includes(v);
export function createReviewController(client){
 let epoch=0,current=null,busy=false;
 function clear(){epoch++;current=null;busy=false;client.clear()}
 async function load(id){
  if(!key(id))throw Error("INVALID_ID");clear();const g=epoch;
  const d=await client.call("review/detail",{applicationId:id});
  if(g!==epoch)throw Error("SESSION_CHANGED");
  if(d?.applicationId!==id||!statuses.has(d.status)||!Number.isSafeInteger(d.revision)||d.revision<0)throw Error("INVALID_RESPONSE");
  current={id,status:d.status,revision:d.revision};
  return {name:String(d.fullName||""),packageName:String(d.packageName||""),status:d.status,revision:d.revision,decisions:d.status==="new"?["in_progress","approved","declined"]:d.status==="in_progress"?["approved","declined"]:[]};
 }
 async function decide(decision,reason,confirmed){
  if(!current||busy||confirmed!==true||!["new","in_progress"].includes(current.status)||!["in_progress","approved","declined"].includes(decision)||current.status===decision||typeof reason!=="string"||!reason.trim()||reason.length>300||/[\x00-\x1f\x7f]/.test(reason))throw Error("INVALID_DECISION");
  const c=current,g=epoch;busy=true;current=null;
  try{const d=await client.call("review/decide",{applicationId:c.id,expectedStatus:c.status,expectedRevision:c.revision,decision,reason:reason.trim()});
   if(g!==epoch)throw Error("SESSION_CHANGED");
   if(d?.applicationId!==c.id||d.status!==decision||d.revision!==c.revision+1)throw Error("INVALID_RESPONSE");
   return {status:d.status,revision:d.revision};
  }finally{if(g===epoch)busy=false}
 }
 return Object.freeze({load,decide,clear});
}
export function mountReview(container,client,status){
 const review=createReviewController(client);let generation=0;
 const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
 function clear(){generation++;review.clear();container.replaceChildren()}
 async function open(id){
  clear();const g=generation;status("Checking administrator access…");
  try{const d=await review.load(id);if(g!==generation)return;
   container.append(el("h3","Audited application review"),el("p",d.name+" • "+d.packageName),el("p","Status: "+d.status+" • Revision "+d.revision));
   if(!d.decisions.length){container.append(el("p","This decision is final. No delete or reopen action."));status("Review loaded.");return}
   const form=document.createElement("form"),select=document.createElement("select"),reason=document.createElement("textarea"),confirm=document.createElement("input"),button=el("button","Record decision");
   for(const v of d.decisions)select.append(new Option(v.replaceAll("_"," "),v));reason.required=true;reason.maxLength=300;confirm.type="checkbox";confirm.required=true;button.type="submit";
   for(const [text,field] of [["Decision",select],["Reason (required)",reason],["I confirm this audited decision",confirm]]){const label=el("label",text+" ");label.append(field);form.append(label)}
   form.append(button);container.append(form);status("Review loaded.");
   form.addEventListener("submit",async e=>{e.preventDefault();if(g!==generation||button.disabled)return;button.disabled=true;try{const r=await review.decide(select.value,reason.value,confirm.checked);if(g===generation){clear();status("Decision saved: "+r.status+". Refresh administrator list.")}}catch{if(g===generation){clear();status("Decision not confirmed. Refresh the record before retrying.")}}});
  }catch{if(g===generation){container.replaceChildren();status("Review access unavailable.")}}
 }
 return {open,clear};
}
