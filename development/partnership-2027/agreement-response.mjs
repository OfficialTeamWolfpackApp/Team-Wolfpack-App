import {reviewResponseStatus} from './agreement-review-access.mjs';
export const AGREEMENT_RESPONSE_ACTIONS=Object.freeze(['accept_for_signing','decline']);
export const DECLINE_REASON_LIMIT=2000;
// Pure proposal: identity and records must be server verified.
// Acceptance for signing is not a signature or a ledger status change.
export function prepareAgreementResponse(input,payload){
 if(!payload||typeof payload!=='object'||Array.isArray(payload)||Object.keys(payload).some(k=>!['responseId','action','confirmed','reason'].includes(k)))throw Error('Invalid response');
 const {responseId,action,confirmed,reason=''}=payload;
 if(typeof responseId!=='string'||!/^[a-f0-9]{32}$/.test(responseId)||!AGREEMENT_RESPONSE_ACTIONS.includes(action)||confirmed!==true)throw Error('Invalid response');
 const now=input?.now??Date.now();
 if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid response time');
 if(typeof reason!=='string')throw Error('Invalid decline reason');
 const normalized=reason.trim().normalize('NFC');
 if(normalized.length>DECLINE_REASON_LIMIT||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(normalized)||(action==='accept_for_signing'&&normalized))throw Error('Invalid decline reason');
 const nextAgreementStatus=reviewResponseStatus({...input,now},action);
 const {agreementRef,revision,documentHash,sponsorUid}=input.agreement;
 const response=Object.freeze({schemaVersion:1,responseId,agreementRef,revision,documentHash,sponsorUid,action,confirmed:true,respondedAt:now,...(action==='decline'?{reason:normalized}:{})});
 return Object.freeze({response,expectedAgreementStatus:'viewed',nextAgreementStatus});
}
