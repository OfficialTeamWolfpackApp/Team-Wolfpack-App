// Candidate only: manual GBP records, not a payment processor.
import {transaction} from "./ledger.mjs";
const fail=code=>{throw Object.assign(Error(code),{code})};
const id=v=>{if(typeof v!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(v)||["__proto__","constructor","prototype"].includes(v))fail("INVALID_INPUT");return v};
const clean=(v,max=100)=>{if(typeof v!=="string"||!v.trim()||v.length>max||/[\x00-\x1f\x7f]/.test(v))fail("INVALID_INPUT");return v.trim()};
const keys=(v,allowed)=>{if(!v||typeof v!=="object"||Array.isArray(v)||Object.keys(v).some(k=>!allowed.includes(k)))fail("INVALID_INPUT")};
const values=root=>Object.values(root?.transactions||{});
export function makeFinancialService({verifyAdministrator,readAgreement,readLedger,transactLedger,clock=Date.now}){
 if([verifyAdministrator,readAgreement,readLedger,transactLedger,clock].some(f=>typeof f!=="function"))throw Error("Trusted server dependencies required");
 const stamp=()=>{const n=clock();if(!Number.isSafeInteger(n)||n<1)fail("CLOCK_UNAVAILABLE");return n};
 async function auth(ctx){let actor;try{actor=await verifyAdministrator(ctx)}catch{}if(typeof actor!=="string"||!actor.trim()||actor.length>128)fail("UNAUTHORIZED");return actor}
 function validateLinked(applicationId,a,requireSigned=true){
  id(applicationId);
  if(!a||a.schemaVersion!==2027||a.agreementId!=="WP27-"+applicationId||!(requireSigned?a.status==="signed":["signed","ended","cancelled"].includes(a.status))||!Number.isSafeInteger(a.terms?.cashPence)||!Number.isSafeInteger(a.terms?.inKindPence)||a.terms.cashPence<0||a.terms.inKindPence<0)fail("AGREEMENT_NOT_ELIGIBLE");
  return a;
 }
 async function linked(applicationId,requireSigned=true){return validateLinked(applicationId,await readAgreement(id(applicationId)),requireSigned)}
 function refundCheck(rows,t){
  if(t.amountPence>0)return;
  const original=rows.find(x=>x.id===t.originalTransactionId);
  if(!original||original.agreementId!==t.agreementId||original.status!=="verified"||original.amountPence<=0)fail("INVALID_REFUND");
  const reserved=rows.filter(x=>x.id!==t.id&&x.originalTransactionId===original.id&&x.status!=="rejected").reduce((sum,x)=>sum-x.amountPence,0);
  if(reserved-t.amountPence>original.amountPence)fail("REFUND_LIMIT");
 }
 async function mutate(fn){let failure;const r=await transactLedger((root,snapshot)=>{failure=undefined;try{if(root&&root.schemaVersion!==1)fail("INVALID_LEDGER");return fn(root||{schemaVersion:1,transactions:{}},snapshot)}catch(e){failure=e;return undefined}});if(!r?.committed){if(failure)throw failure;fail("TRANSACTION_ABORTED")}return r.value}
 return {
  async create(ctx,input){
   const actor=await auth(ctx);keys(input,["applicationId","id","date","amountPence","reference","originalTransactionId","reason"]);
   // Closed agreements may reconcile a refund against an existing verified receipt only.
   const requireSigned=!(Number.isSafeInteger(input.amountPence)&&input.amountPence<0);
   const a=await linked(input.applicationId,requireSigned),tid=id(input.id),reason=clean(input.reason,300);
   let t;try{t=transaction({id:tid,agreementId:a.agreementId,date:input.date,amountPence:input.amountPence,reference:clean(input.reference),status:"pending"})}catch{fail("INVALID_INPUT")}
   if(t.amountPence<0)t.originalTransactionId=id(input.originalTransactionId);
   else if(input.originalTransactionId!==undefined)fail("INVALID_INPUT");
   const now=stamp(),record={...t,applicationId:input.applicationId,revision:1,createdAt:now,createdBy:actor,history:{r000001:{action:"create",actor,at:now,reason}}};
   const root=await mutate((root,snapshot)=>{
    if(snapshot){const latest=validateLinked(input.applicationId,snapshot.agreements?.[input.applicationId],requireSigned);if(latest.terms.cashPence!==a.terms.cashPence||latest.terms.inKindPence!==a.terms.inKindPence)fail("AGREEMENT_NOT_ELIGIBLE")}
    const rows=values(root);
    if(rows.some(x=>x.id===tid))fail("DUPLICATE_ID");
    if(rows.some(x=>x.reference.toLowerCase()===t.reference.toLowerCase()))fail("DUPLICATE_REFERENCE");
    if(rows.length>=1000)fail("LEDGER_CAPACITY");
    refundCheck(rows,t);
    return {...root,transactions:{...root.transactions,[tid]:record}};
   });return root.transactions[tid];
  },
  async review(ctx,input){
   const actor=await auth(ctx);keys(input,["id","expectedRevision","action","reason","confirmVerified","evidenceReference"]);
   const tid=id(input.id),reason=clean(input.reason,300);
   if(!["verify","reject"].includes(input.action)||!Number.isInteger(input.expectedRevision))fail("INVALID_INPUT");
   const verify=input.action==="verify";
   if(verify&&input.confirmVerified!==true)fail("CONFIRMATION_REQUIRED");
   const evidence=verify?clean(input.evidenceReference):null;
   if(!verify&&(input.confirmVerified!==undefined||input.evidenceReference!==undefined))fail("INVALID_INPUT");
   const now=stamp();
   const root=await mutate(root=>{
    const rows=values(root),t=rows.find(x=>x.id===tid);
    if(!t)fail("NOT_FOUND");if(t.revision!==input.expectedRevision)fail("REVISION_CONFLICT");if(t.status!=="pending")fail("INVALID_TRANSITION");
    if(verify)refundCheck(rows,t);
    const event={action:input.action,actor,at:now,reason,...(verify?{evidenceReference:evidence}:{})};
    return {...root,transactions:{...root.transactions,[tid]:{...t,status:verify?"verified":"rejected",revision:2,history:{...t.history,r000002:event}}}};
   });return root.transactions[tid];
  },
  async summary(ctx,input){
   await auth(ctx);keys(input,["applicationId"]);const a=await linked(input.applicationId,false);
   const rows=values(await readLedger()).filter(t=>t.agreementId===a.agreementId);
   const verified=rows.filter(t=>t.status==="verified"),received=verified.reduce((s,t)=>s+t.amountPence,0);
   return {agreementId:a.agreementId,agreementStatus:a.status,cashAgreed:a.terms.cashPence,inKindAgreed:a.terms.inKindPence,received,outstanding:Math.max(0,a.terms.cashPence-received),overpaid:Math.max(0,received-a.terms.cashPence),pending:rows.filter(t=>t.status==="pending").length,transactions:rows};
  }
 };
}
