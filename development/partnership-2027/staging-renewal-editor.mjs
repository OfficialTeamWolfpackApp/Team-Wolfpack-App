import {PACKAGES,dateValid} from "./ledger.mjs";
const actions={draft:["revise","offer","cancel"],offered:["revise","accept","decline","cancel"],accepted:["approve","cancel"],approved_pending_activation:[],declined:[],cancelled:[]};
const text=(v,max)=>{if(typeof v!=="string"||!v.trim()||v.length>max||/[\x00-\x1f\x7f]/.test(v))throw Error("INVALID_TEXT");return v.trim()};
const pence=v=>{if(typeof v!=="string"||!/^\d{1,6}(?:\.\d{1,2})?$/.test(v))throw Error("INVALID_AMOUNT");const [a,b=""]=v.split(".");const n=Number(a)*100+Number(b.padEnd(2,"0"));if(n>10000000)throw Error("INVALID_AMOUNT");return n};
export function renewalChoices(term,preview){
 if(!term||!["signed","ended"].includes(term.status)||!Object.hasOwn(PACKAGES,term.packageId)||preview?.agreementId!==term.agreementId)throw Error("INVALID_SOURCE");
 const r=preview.renewal;if(r&&(r.applicationId!==term.termId||r.sourceAgreementId!==term.agreementId||!Number.isSafeInteger(r.revision)||r.revision<1||!Object.hasOwn(actions,r.status)))throw Error("INVALID_RENEWAL");
 return r?actions[r.status].slice():["create"];
}
export function renewalRequest(term,preview,action,input){
 if(!renewalChoices(term,preview).includes(action)||input?.confirmed!==true)throw Error("CONFIRMATION_REQUIRED");
 const body={applicationId:term.termId,reason:text(input.reason,300)};
 if(action!=="create"){body.action=action;body.expectedRevision=preview.renewal.revision}
 if(action==="create"||action==="revise"){
  const t=input.terms;if(!t||!Object.hasOwn(PACKAGES,t.packageId)||PACKAGES[t.packageId].type!==PACKAGES[term.packageId].type||!dateValid(t.start)||!dateValid(t.end)||t.start<=term.end)throw Error("INVALID_TERMS");
  const days=(Date.parse(t.end+"T00:00:00Z")-Date.parse(t.start+"T00:00:00Z"))/86400000+1;if(![365,366].includes(days))throw Error("ANNUAL_TERM_REQUIRED");
  body.terms={packageId:t.packageId,cashPence:pence(t.cash),inKindPence:pence(t.kind),start:t.start,end:t.end,benefits:text(t.benefits,3000)};
 }
 if(action==="accept"){if(input.accepted!==true)throw Error("ACCEPTANCE_REQUIRED");body.confirmAccepted=true;body.acceptanceReference=text(input.acceptanceReference,150)}
 return {route:action==="create"?"renewals/create":"renewals/update",body};
}
export function mountRenewalEditor(container,call,refresh){
 let epoch=0;const el=(tag,t)=>{const n=document.createElement(tag);n.textContent=t;return n};
 function clear(){epoch++;container.replaceChildren()}
 function render(term,preview){
  clear();const g=epoch,choices=renewalChoices(term,preview),r=preview.renewal;
  container.append(el("h2","Renewal offer management"),el("p","Current status: "+(r?.status||"No draft")+" • "+preview.status));
  if(r)container.append(el("p",r.terms.packageId+" • "+r.terms.start+" to "+r.terms.end));
  if(!choices.length)return;
  const form=document.createElement("form"),action=document.createElement("select"),terms=document.createElement("div"),accept=document.createElement("div");
  const field=(parent,label,tag,type,max)=>{const node=document.createElement(tag);if(type)node.type=type;if(max)node.maxLength=max;const wrapper=el("label",label+" ");wrapper.append(node);parent.append(wrapper);return node};
  for(const v of choices)action.append(new Option(v==="offer"?"Record offer sent (manual)":v==="accept"?"Record acceptance (manual)":v,v));
  const label=el("label","Action ");label.append(action);form.append(label,terms,accept);
  const packageId=field(terms,"Package","select"),cash=field(terms,"Cash contribution (£)","input","text"),kind=field(terms,"In-kind value (£)","input","text"),start=field(terms,"Start date","input","date"),end=field(terms,"End date","input","date"),benefits=field(terms,"Agreed benefits","textarea",null,3000);
  for(const [id,p] of Object.entries(PACKAGES))if(p.type===PACKAGES[term.packageId].type)packageId.append(new Option(p.name,id));
  packageId.value=r?.terms.packageId||term.packageId;
  cash.value=r?(r.terms.cashPence/100).toFixed(2):"0";kind.value=r?(r.terms.inKindPence/100).toFixed(2):"0";start.value=r?.terms.start||"";end.value=r?.terms.end||"";benefits.value=r?.terms.benefits||"";
  const acceptanceReference=field(accept,"Acceptance evidence reference","input","text",150),accepted=field(accept,"I manually confirmed acceptance","input","checkbox");
  const reason=field(form,"Audit reason","input","text",300),confirmed=field(form,"Confirm this action","input","checkbox"),button=el("button","Save renewal action"),msg=el("p","");button.type="submit";form.append(button,msg);container.append(form);
  const sync=()=>{const t=["create","revise"].includes(action.value),a=action.value==="accept";terms.hidden=!t;accept.hidden=!a;for(const f of [packageId,cash,kind,start,end,benefits])f.required=t;acceptanceReference.required=a;accepted.required=a;reason.required=true;confirmed.required=true};action.addEventListener("change",sync);sync();
  form.addEventListener("submit",async e=>{e.preventDefault();if(g!==epoch||button.disabled)return;button.disabled=true;
   try{const req=renewalRequest(term,preview,action.value,{confirmed:confirmed.checked,reason:reason.value,accepted:accepted.checked,acceptanceReference:acceptanceReference.value,terms:{packageId:packageId.value,cash:cash.value,kind:kind.value,start:start.value,end:end.value,benefits:benefits.value}});await call(req.route,req.body);if(g===epoch){clear();await refresh()}}
   catch{if(g===epoch){msg.textContent="Action not confirmed. Refresh the annual terms before retrying.";button.disabled=true}}
  });
 }
 return {clear,render};
}
