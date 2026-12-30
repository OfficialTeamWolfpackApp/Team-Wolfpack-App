// Pure draft document builder. No persistence, signature or ledger mutation.
import {BUSINESS_AGREEMENTS} from './agreement-business.mjs';
import {PERSONAL_AGREEMENTS} from './agreement-personal.mjs';
import {CREATOR_AGREEMENTS} from './agreement-creator.mjs';
import {BRAND_AGREEMENTS} from './agreement-brand.mjs';
import {buildContributionSchedule} from './agreement-contributions.mjs';
import {buildBenefitSchedule} from './agreement-benefits.mjs';
const templates=Object.freeze({...BUSINESS_AGREEMENTS,...PERSONAL_AGREEMENTS,...CREATOR_AGREEMENTS,...BRAND_AGREEMENTS});
function str(v,label,max=4000,required=true){
 if(typeof v!=='string'||v.length>max||(required&&!v.trim())||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))throw new Error('Invalid '+label);
 return v.trim();
}
function date(v,label){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw new Error('Invalid '+label);return v}
function object(v,label){if(!v||typeof v!=='object'||Array.isArray(v))throw new Error('Invalid '+label);return v}
function freeze(v){if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v}
export function getDocumentTemplate(id){if(!Object.hasOwn(templates,id))throw new Error('Unknown package');return templates[id]}
export function buildAgreementDraft(input){
 object(input,'draft');
 const t=getDocumentTemplate(input.packageId);
 const agreementRef=str(input.agreementRef,'agreement reference',80);
 if(!/^[A-Z0-9][A-Z0-9-]*$/.test(agreementRef))throw new Error('Invalid agreement reference');
 const revision=input.revision;
 if(!Number.isSafeInteger(revision)||revision<1||revision>999999)throw new Error('Invalid revision');
 const d=object(input.duration,'duration'),start=date(d.start,'start date');
 if(!['fixed','ongoing'].includes(d.type))throw new Error('Invalid duration type');
 const end=d.type==='fixed'?date(d.end,'end date'):'';
 if(d.type==='ongoing'&&d.end)throw new Error('Ongoing agreement cannot have end date');
 if(end&&end<start)throw new Error('End precedes start');
 const review=d.review?date(d.review,'review date'):'';
 if(review&&(review<start||(end&&review>end)))throw new Error('Review outside term');
 const raw=object(input.particulars,'particulars'),particulars={};
 const reserved=new Set(['duration','benefitSchedule']);
 for(const k of Object.keys(raw))if(!t.requiredParticulars.includes(k)||reserved.has(k))throw new Error('Unknown particular '+k);
 for(const k of t.requiredParticulars)if(!reserved.has(k))particulars[k]=str(Object.hasOwn(raw,k)?raw[k]:'',k,4000,false);
 const structured=input.benefitSchedule==null?null:object(input.benefitSchedule,'structured benefit schedule');
 if(structured&&input.benefits!=null&&(!Array.isArray(input.benefits)||input.benefits.length))throw Error('Structured benefits conflict with legacy benefits');
 if(structured&&structured.packageId!=null&&structured.packageId!==t.packageId)throw Error('Benefit package mismatch');
 const benefitSchedule=structured?buildBenefitSchedule(t.packageId,structured.benefits,structured.customBenefits):null;
 if(benefitSchedule)for(const b of [...benefitSchedule.benefits,...benefitSchedule.customBenefits])if(b.deliveryDate&&(b.deliveryDate<start||(end&&b.deliveryDate>end)))throw Error('Benefit delivery date outside term');
 const legacy=structured?[]:input.benefits;
 if(!Array.isArray(legacy)||legacy.length>t.benefits.length)throw new Error('Invalid benefit selection');
 const seen=new Set();
 const benefits=legacy.map(b=>{object(b,'benefit');if(!Number.isInteger(b.index)||b.index<0||b.index>=t.benefits.length||seen.has(b.index))throw new Error('Invalid or duplicate benefit');seen.add(b.index);return {index:b.index,title:t.benefits[b.index],schedule:str(b.schedule??'','benefit schedule',2000,false)}});
 const contributions=input.contributions==null?null:buildContributionSchedule(input.contributions);
 if(contributions){
  for(const k of ['contributionSchedule','inKindSchedule'])if(particulars[k])throw new Error('Structured contributions conflict with legacy '+k);
  for(const due of contributions.cash.dueDates)if(due<start||(end&&due>end))throw new Error('Payment date outside term');
 }
 const missing=Object.entries(particulars).filter(([,v])=>!v).map(([k])=>k);
 if(contributions){
  for(const [key,mode] of [['contributionSchedule',contributions.cash.mode],['inKindSchedule',contributions.inKind.mode]]){
   const i=missing.indexOf(key);
   if(i>=0&&mode!=='unconfirmed')missing.splice(i,1);
   if(mode==='unconfirmed'&&i<0)missing.push(key);
  }
 }
 const scheduled=benefitSchedule?[...benefitSchedule.benefits,...benefitSchedule.customBenefits]:benefits;
 if(!scheduled.length||scheduled.some(b=>!b.schedule))missing.push('benefitSchedule');
 return freeze({schemaVersion:1,documentRef:agreementRef+'-D'+String(revision).padStart(3,'0'),agreementRef,revision,status:'draft',templateRef:t.templateRef,templateVersion:t.version,packageId:t.packageId,programme:t.programme,title:t.title,duration:{type:d.type,start,end,review},particulars,...(contributions?{contributions}:{}),benefits,...(benefitSchedule?{benefitSchedule}:{}),clauses:t.clauses.map(c=>({...c})),missingParticulars:missing,particularsComplete:missing.length===0,signatureEligible:false});
}
