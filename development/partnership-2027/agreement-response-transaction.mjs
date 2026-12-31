import {prepareAgreementResponse} from './agreement-response.mjs';
import {applyAmendmentSubmission} from './agreement-amendment-transaction.mjs';
function map(v){if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid transaction aggregate');return v}
function assertNoResponse(current){
 const a=map(current.agreement);
 if(a.status!=='viewed')throw Error('Response conflict');
 for(const records of [map(current.responses),map(current.requests)]){
  if(Object.values(records).some(r=>r.agreementRef===a.agreementRef&&r.revision===a.revision))throw Error('Existing sponsor response');
 }
}
// Both submission routes must use the same authoritative aggregate and atomic
// transaction. These pure reducers do not themselves provide database locking.
export function applyAgreementResponse(current,proposal){
 assertNoResponse(current);
 const a=current.agreement,r=map(proposal.response);
 if(r.schemaVersion!==1||r.confirmed!==true||typeof r.responseId!=='string'||!/^[a-f0-9]{32}$/.test(r.responseId)||!Number.isSafeInteger(r.respondedAt)||r.respondedAt<0||proposal.expectedAgreementStatus!=='viewed')throw Error('Invalid response proposal');
 const next=r.action==='accept_for_signing'?'accepted_for_signing':r.action==='decline'?'declined':null;
 if(!next||proposal.nextAgreementStatus!==next)throw Error('Invalid response transition');
 for(const key of ['agreementRef','revision','documentHash','sponsorUid'])if(a[key]!==r[key])throw Error('Response binding conflict');
 if(Object.hasOwn(current.responses,r.responseId))throw Error('Duplicate response reference');
 return {...current,agreement:{...a,status:next},responses:{...current.responses,[r.responseId]:r}};
}
export function applyExclusiveAmendmentSubmission(current,proposal){
 assertNoResponse(current);
 return applyAmendmentSubmission(current,proposal);
}
// Revalidate invitation, identity and time against the current transaction
// snapshot before applying. Never use a client-supplied proposal.
export function transactAgreementResponse(current,{identity,token,now=Date.now()},payload){
 const proposal=prepareAgreementResponse({agreement:current.agreement,invitation:current.invitation,identity,token,now},payload);
 return applyAgreementResponse(current,proposal);
}
