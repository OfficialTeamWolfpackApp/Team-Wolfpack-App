import {agreement,validateLedger,ukToday,PACKAGES} from "./ledger.mjs";
const admins=new Set(["PRGa9TsCW0QDn1QtoUXyYjEi7YB3","SlpEQYl94DaH6j42QUyl8Kv2ujJ3"]);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function fingerprint(a){return JSON.stringify([a.name,a.packageId,a.start,a.end,a.agreementStatus])}
function replay(a,prev,event,records){
 const list=records.get(a.id)||[],last=list.at(-1);
 const op=event.op;
 if(last&&!last.revoked&&!last.replaced&&fingerprint(a)!==fingerprint(last.a))last.replaced=event.at;
 if(!prev||!same(prev,a)||!["signed","active_verbal"].includes(a.agreementStatus))return;
 if(op==="issue"&&(!last||last.replaced||last.revoked)){
  list.push({a,at:event.at,index:list.length,history:[event]});records.set(a.id,list);return true
 }
 if(last&&!last.revoked&&!last.replaced&&["reissue","revoke"].includes(op)){
  last.history.push(event);if(op==="revoke")last.revoked=event.at;return true
 }
}
async function reference(a,index){
 const bytes=new TextEncoder().encode(JSON.stringify(index?["TWP-2027",a.id,index]:["TWP-2027",a.id]));
 const digest=await crypto.subtle.digest("SHA-256",bytes);
 return "TWP-CERT-"+Array.from(new Uint8Array(digest,0,10),n=>n.toString(16).padStart(2,"0")).join("").toUpperCase().match(/.{5}/g).join("-")
}
function statusOf(a,item,today){
 return item?.revoked?"Revoked":item?.replaced?"Replaced":a.end&&a.end<today?"Expired":!item?"No issue recorded":a.start>today?"Scheduled":"Active"
}
export async function lookup(entries,key,day=ukToday()){
 const records=new Map(),agreements=new Map();
 for(let i=1,count=Object.keys(entries).length;i<=count;i++){
  const e=entries["r"+i];
  if(e.seq!==i||!admins.has(e.by))throw Error("Invalid ledger");
  if(e.kind==="transaction")continue;
  const data=JSON.parse(e.payload);
  if(i===1&&e.kind==="import"){
   for(const a of validateLedger(data).agreements)agreements.set(a.id,a);
   continue
  }
  if(e.kind!=="agreement")throw Error("Invalid event");
  const a=agreement(data);
  replay(a,agreements.get(a.id),{op:data.certAction,key:data.scanKey,at:e.at},records);
  agreements.set(a.id,a)
 }
 let match;
 for(const list of records.values())for(const item of list){
  const first=item.history.find(e=>["issue","reissue"].includes(e.op)&&/^[0-9a-f]{32}$/.test(e.key));
  if(first?.key!==key)continue;
  if(match)throw Error("Ambiguous code");
  match=item
 }
 if(!match)return {status:"Unknown"};
 const {a,index}=match;
 return {status:statusOf(a,match,day),serial:await reference(a,index),start:a.start,end:a.end,level:PACKAGES[a.packageId].name,agreementType:a.agreementStatus==="active_verbal"?"Active verbal agreement":"Signed written agreement"}
}
