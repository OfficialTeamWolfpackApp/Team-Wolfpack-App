import {getAgreementTemplate} from './agreement-catalogue.mjs';
function str(v,label,max=2000){if(typeof v!=='string'||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))throw Error('Invalid '+label);return v.trim()}
function date(v){if(v==null||v==='')return null;if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw Error('Invalid delivery date');return v}
function freeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v)}return v}
export function buildBenefitSchedule(packageId,selected,custom=[]){
 const t=getAgreementTemplate(packageId);
 if(!Array.isArray(selected)||selected.length>t.benefits.length)throw Error('Invalid benefit selection');
 if(!Array.isArray(custom)||custom.length>100)throw Error('Invalid custom benefits');
 const seen=new Set();
 const normalize=v=>v.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 const titles=new Set(t.benefits.map(normalize));
 const ids=new Set();
 const fields=b=>{
  const quantity=b.quantity??null;
  if(quantity!==null&&(!Number.isSafeInteger(quantity)||quantity<1||quantity>100000))throw Error('Invalid quantity');
  const frequency=b.frequency??null;
  if(frequency!==null&&!['one-off','weekly','monthly','quarterly','annual','per-event','custom'].includes(frequency))throw Error('Invalid frequency');
  return {description:str(b.description??'','description'),responsibleParty:str(b.responsibleParty??'','responsible party',200),quantity,frequency,deliveryDate:date(b.deliveryDate),deliveryMethod:str(b.deliveryMethod??'','delivery method',200),conditions:str(b.conditions??'','conditions'),notes:str(b.notes??'','notes'),schedule:str(b.schedule??'','schedule')};
 };
 const benefits=selected.map(b=>{
  if(!b||typeof b!=='object'||Array.isArray(b)||!Number.isInteger(b.index)||b.index<0||b.index>=t.benefits.length||seen.has(b.index))throw Error('Invalid or duplicate benefit');
  seen.add(b.index);
  return {index:b.index,title:t.benefits[b.index],...fields(b)};
 });
 const customBenefits=custom.map(b=>{
  if(!b||typeof b!=='object'||Array.isArray(b))throw Error('Invalid custom benefit');
  const id=str(b.id,'custom benefit ID',80),title=str(b.title,'custom benefit title',200);
  if(!/^CUSTOM-[A-Z0-9][A-Z0-9-]*$/.test(id)||ids.has(id)||!title||titles.has(normalize(title)))throw Error('Invalid or duplicate custom benefit');
  ids.add(id);titles.add(normalize(title));
  return {id,title,...fields(b)};
 });
 return freeze({schemaVersion:1,packageId,benefits,customBenefits,status:'draft',signatureEligible:false});
}
