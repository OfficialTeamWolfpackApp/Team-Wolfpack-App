import {buildAgreementDraft} from './agreement-model.mjs';
import {prepareAmendmentReview} from './agreement-amendment-review.mjs';
// Authoritative records only. Preparing a draft does not supersede the source.
// Reserve the revision atomically and retain the original PDF and review.
export function prepareRevisedAgreement({agreement,request,review,identity,now=Date.now()}={},draftInput){
 if(identity?.role!=='admin'||identity.emailVerified!==true||typeof identity.uid!=='string'||!identity.uid)throw Error('Revision denied');
 if(agreement?.status!=='changes_requested'||request?.status!=='reviewed'||review?.schemaVersion!==1||review.requestId!==request.requestId)throw Error('Revision denied');
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(review.reviewedAt)||now<review.reviewedAt)throw Error('Invalid revision time');
 for(const key of ['agreementRef','revision','documentHash'])if(agreement[key]!==request[key]||agreement[key]!==review[key])throw Error('Revision denied');
 if(agreement.sponsorUid!==request.sponsorUid||typeof agreement.sponsorUid!=='string'||!agreement.sponsorUid||!/^[a-f0-9]{64}$/.test(agreement.documentHash))throw Error('Revision denied');
 const validated=prepareAmendmentReview({agreement,request:{...request,status:'submitted'},identity:{role:'admin',emailVerified:true,uid:review.reviewedBy},now:review.reviewedAt},{decisions:review.decisions});
 if(validated.decisions.some(d=>d.decision==='discuss'))throw Error('Unresolved amendment discussion');
 if(!draftInput||typeof draftInput!=='object'||Array.isArray(draftInput))throw Error('Invalid draft');
 const revision=agreement.revision+1;
 if(!Number.isSafeInteger(agreement.revision)||agreement.revision<1||revision>999999)throw Error('Invalid revision');
 if(draftInput.agreementRef!==undefined&&draftInput.agreementRef!==agreement.agreementRef)throw Error('Reference mismatch');
 if(draftInput.revision!==undefined&&draftInput.revision!==revision)throw Error('Revision mismatch');
 const draft=buildAgreementDraft({...draftInput,agreementRef:agreement.agreementRef,revision});
 return Object.freeze({draft,sponsorUid:agreement.sponsorUid,source:Object.freeze({agreementRef:agreement.agreementRef,revision:agreement.revision,documentHash:agreement.documentHash,requestId:request.requestId,reviewedAt:review.reviewedAt}),preparedBy:identity.uid,preparedAt:now,expectedSourceStatus:'changes_requested',expectedRequestStatus:'reviewed'});
}
