// Draft-only contribution schedules; no transaction creation or ledger mutation.
const modes=['none','fixed','variable','unconfirmed'];
const frequencies=['one-off','monthly','quarterly','annual','custom'];
function obj(v,label){if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid '+label);return v}
function str(v,label,max=2000){if(typeof v!=='string'||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))throw Error('Invalid '+label);return v.trim()}
function amount(v,label){if(!Number.isSafeInteger(v)||v<0||v>10000000)throw Error('Invalid '+label);return v}
function date(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw Error('Invalid due date');return v}
function freeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v)}return v}
export function buildContributionSchedule(input){
 const x=obj(input,'contributions'),cash=obj(x.cash,'cash'),kind=obj(x.inKind,'in-kind');
 if(!modes.includes(cash.mode)||!modes.includes(kind.mode))throw Error('Invalid commitment mode');
 const term=cash.mode==='fixed'?amount(cash.amountPence,'fixed amount'):null;
 if(cash.mode!=='fixed'&&cash.amountPence!=null)throw Error('Non-fixed commitment cannot specify fixed amount');
 if(cash.mode==='fixed'&&term===0)throw Error('Use none for no fixed cash contribution');
 const frequency=cash.frequency??null;
 if(frequency!==null&&!frequencies.includes(frequency))throw Error('Invalid frequency');
 if(cash.mode==='fixed'&&!frequency)throw Error('Fixed commitment requires frequency');
 if(['none','unconfirmed'].includes(cash.mode)&&frequency!==null)throw Error('Frequency not applicable');
 const dueDates=cash.dueDates??[];
 if(!Array.isArray(dueDates)||dueDates.length>100)throw Error('Invalid due dates');
 const dates=dueDates.map(date);
 if(new Set(dates).size!==dates.length)throw Error('Duplicate due dates');
 if(['none','unconfirmed'].includes(cash.mode)&&dates.length)throw Error('Due dates not applicable');
 const items=kind.items??[];
 if(!Array.isArray(items)||items.length>100)throw Error('Invalid product items');
 if(['none','unconfirmed'].includes(kind.mode)&&items.length)throw Error('Items not applicable');
 if(kind.mode==='fixed'&&!items.length)throw Error('Fixed in-kind commitment requires items');
 const products=items.map(raw=>{const p=obj(raw,'item');if(!['clothing','equipment','product','service','discount','other'].includes(p.category))throw Error('Invalid item category');const description=str(p.description,'description');if(!description)throw Error('Missing description');return {category:p.category,description,valuationPence:p.valuationPence==null?null:amount(p.valuationPence,'valuation'),delivery:str(p.delivery??'','delivery'),conditions:str(p.conditions??'','conditions')}});
 const historical=x.previouslyReceivedPence==null?null:amount(x.previouslyReceivedPence,'historical receipt');
 return freeze({schemaVersion:1,currency:'GBP',cash:{mode:cash.mode,amountPence:term,frequency,dueDates:dates,conditions:str(cash.conditions??'','cash conditions')},inKind:{mode:kind.mode,items:products,conditions:str(kind.conditions??'','in-kind conditions')},previouslyReceivedPence:historical,previouslyReceivedNote:str(x.previouslyReceivedNote??'','historical note'),status:'draft',signatureEligible:false});
}
