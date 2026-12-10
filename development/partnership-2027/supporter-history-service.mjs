// Owner-only projection across annual term chain; never updates profiles or legacy roles.
import {PACKAGES,dateValid,ukToday} from "./ledger.mjs";
import {RECOGNITION} from "./recognition.mjs";
const fail=code=>{throw Object.assign(Error(code),{code})};
const key=v=>{if(typeof v!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(v)||["__proto__","constructor","prototype"].includes(v))fail("INVALID_ID");return v};
export function makeSupporterHistoryService({getOwn,readChain,readAgreement,readRecognition,readRenewal,readLedger,readSnapshot,clock=Date.now}){
 if([getOwn,readChain,readAgreement,readRecognition,readRenewal,readLedger,clock].some(f=>typeof f!=="function"))throw Error("Trusted dependencies required");
 return {async history(ctx,input){
  if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).some(k=>k!=="applicationId"))fail("INVALID_INPUT");
  const rootId=key(input.applicationId),own=await getOwn(ctx,{applicationId:rootId});
  if(own?.applicationReference!==rootId)fail("NOT_FOUND");
  const at=clock();if(!Number.isSafeInteger(at)||at<1)fail("CLOCK_UNAVAILABLE");
  const snapshot=readSnapshot?await readSnapshot():undefined;
  if(readSnapshot&&snapshot?.trackingLinks?.[rootId]?.state!=="linked")fail("NOT_FOUND");
  const agreementRead=id=>readSnapshot?Promise.resolve(snapshot?.agreements?.[id]):readAgreement(id);
  const recognitionRead=id=>readSnapshot?Promise.resolve(snapshot?.recognitions?.[id]):readRecognition(id);
  const renewalRead=id=>readSnapshot?Promise.resolve(snapshot?.renewals?.[id]):readRenewal(id);
  const today=ukToday(new Date(at)),[initial,chain]=await Promise.all([agreementRead(rootId),readSnapshot?Promise.resolve(snapshot?.termChains?.[rootId]):readChain(rootId)]);
  const ids=Object.keys(chain||{});if(ids.length>20)fail("CHAIN_CAPACITY");
  const terms=initial?[initial,...await Promise.all(ids.map(id=>agreementRead(key(id))))]:[];
  if(!initial&&ids.length)fail("SOURCE_CHANGED");
  if(terms.some(a=>!a||a.schemaVersion!==2027||typeof a.applicationId!=="string"||a.agreementId!=="WP27-"+a.applicationId||!Object.hasOwn(PACKAGES,a.packageId)||PACKAGES[a.packageId].type!==own.programme||a.programme!==own.programme||!["draft","sent","signed","ended","cancelled"].includes(a.status)||!dateValid(a.terms?.start)||!dateValid(a.terms?.end)||a.terms.start>a.terms.end))fail("SOURCE_CHANGED");
  if(initial&&(initial.applicationId!==rootId||initial.rootApplicationId||initial.packageId!==own.packageId))fail("SOURCE_CHANGED");
  terms.sort((a,b)=>a.terms.start.localeCompare(b.terms.start));
  for(let i=1;i<terms.length;i++){const a=terms[i],p=terms[i-1];if(a.rootApplicationId!==rootId||!ids.includes(a.applicationId)||a.previousAgreementId!==p.agreementId||a.terms.start<=p.terms.end)fail("SOURCE_CHANGED")}
  if(initial&&terms[0].applicationId!==rootId)fail("SOURCE_CHANGED");
  const visible=terms.filter(a=>["signed","ended","cancelled"].includes(a.status));
  const ledger=visible.length?(readSnapshot?snapshot?.financialLedger:await readLedger()):null;
  if(ledger&&ledger.schemaVersion!==1)fail("INVALID_LEDGER");
  const results=[];
  for(const a of visible){
   const id=a.applicationId,[r,n]=await Promise.all([recognitionRead(id),renewalRead(id)]);
   const p=RECOGNITION.find(x=>x.packageId===a.packageId&&x.programme===a.programme);
   const received=Object.values(ledger?.transactions||{}).filter(t=>t.agreementId===a.agreementId&&t.status==="verified").reduce((s,t)=>s+t.amountPence,0);
   const current=a.status==="signed"&&a.terms.start<=today&&today<=a.terms.end;
   const eligible=["agreement_signed","agreement_ended"].includes(own.status)&&current&&p&&r?.schemaVersion===2027&&r.status==="issued"&&r.applicationId===id&&r.agreementId===a.agreementId&&r.badgeId===p.badgeId&&r.packageId===p.packageId&&r.validFrom===a.terms.start&&r.validUntil===a.terms.end&&Number.isSafeInteger(a.terms.cashPence)&&a.terms.cashPence>=0&&Number.isSafeInteger(received)&&received>=a.terms.cashPence;
   let badge=null;if(eligible){const latest=readSnapshot?r:await readRecognition(id);if(latest?.revision===r.revision&&latest.status==="issued")badge={badgeId:p.badgeId,packageName:p.name,validUntil:r.validUntil}}
   const renewalStatus=n?.schemaVersion===2027&&n.applicationId===id&&["offered","accepted","approved_pending_activation","declined","cancelled"].includes(n.status)?n.status:null;
   results.push({termId:id,packageName:PACKAGES[a.packageId].name,packageId:a.packageId,start:a.terms.start,end:a.terms.end,status:a.status==="signed"?(current?"current":today<a.terms.start?"upcoming":"expired"):a.status,renewalStatus,badge});
  }
  const fresh=await getOwn(ctx,{applicationId:rootId});
  if(JSON.stringify(fresh)!==JSON.stringify(own))fail("CONFLICT");
  return {application:own,terms:results};
 }};
}
