import {reviewResponseStatus} from './agreement-review-access.mjs';
export const AMENDMENT_CATEGORIES=Object.freeze(['financial_contributions','products_services','benefits','duration','contractual_terms','particulars','other']);
export const AMENDMENT_LIMITS=Object.freeze({items:20,description:2000});
// Pure transition proposal. Persist the request and status atomically against
// authoritative current agreement and invitation records; never edit the PDF.
export function prepareAmendmentRequest(input,{requestId,items}={}){
 const now=input?.now??Date.now();
 if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid request time');
 const status=reviewResponseStatus({...input,now},'request_changes');
 if(typeof requestId!=='string'||!/^[a-f0-9]{32}$/.test(requestId))throw Error('Invalid request identifier');
 if(!Array.isArray(items)||items.length<1||items.length>AMENDMENT_LIMITS.items)throw Error('Invalid amendment items');
 const seen=new Set();
 const changes=items.map(item=>{
  if(!item||typeof item!=='object'||Array.isArray(item)||Object.keys(item).some(k=>!['category','description'].includes(k)))throw Error('Invalid amendment item');
  if(!AMENDMENT_CATEGORIES.includes(item.category)||typeof item.description!=='string')throw Error('Invalid amendment item');
  const description=item.description.trim().normalize('NFC');
  if(!description||description.length>AMENDMENT_LIMITS.description||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(description))throw Error('Invalid amendment description');
  const key=item.category+'\n'+description;
  if(seen.has(key))throw Error('Duplicate amendment item');
  seen.add(key);
  return Object.freeze({category:item.category,description});
 });
 const {agreementRef,revision,documentHash,sponsorUid}=input.agreement;
 const request=Object.freeze({schemaVersion:1,requestId,agreementRef,revision,documentHash,sponsorUid,submittedAt:now,status:'submitted',items:Object.freeze(changes)});
 return Object.freeze({request,expectedAgreementStatus:'viewed',nextAgreementStatus:status});
}
