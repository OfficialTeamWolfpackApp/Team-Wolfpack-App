import {prepareRevisedAgreement} from './agreement-amendment-revision.mjs';
// Pure reducers for a trusted transaction adapter. The complete aggregate must
// be read and written atomically, with retries on concurrent modifications.
function map(value){if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid transaction aggregate');return value}
export function applyAmendmentSubmission(current,proposal){
 const agreement=map(current.agreement),requests=map(current.requests),request=map(proposal.request);
 if(agreement.status!=='viewed'||proposal.expectedAgreementStatus!=='viewed'||proposal.nextAgreementStatus!=='changes_requested'||request.status!=='submitted'||!/^[a-f0-9]{32}$/.test(request.requestId))throw Error('Submission conflict');
 for(const key of ['agreementRef','revision','documentHash','sponsorUid'])if(agreement[key]!==request[key])throw Error('Submission conflict');
 if(Object.hasOwn(requests,request.requestId)||Object.values(requests).some(r=>r.agreementRef===agreement.agreementRef&&r.revision===agreement.revision))throw Error('Duplicate amendment submission');
 return {...current,agreement:{...agreement,status:'changes_requested'},requests:{...requests,[request.requestId]:request}};
}
export function reserveAmendmentRevision(current,{requestId,identity,now=Date.now(),draftInput}){
 const requests=map(current.requests),reviews=map(current.reviews),revisions=map(current.revisions);
 if(typeof requestId!=='string'||!/^[a-f0-9]{32}$/.test(requestId)||!Object.hasOwn(requests,requestId)||!Object.hasOwn(reviews,requestId))throw Error('Revision denied');
 const prepared=prepareRevisedAgreement({agreement:current.agreement,request:requests[requestId],review:reviews[requestId],identity,now},draftInput);
 const key=String(prepared.draft.revision);
 if(Object.hasOwn(revisions,key)||Object.values(revisions).some(r=>r.source?.requestId===requestId))throw Error('Duplicate revision reservation');
 return {...current,revisions:{...revisions,[key]:prepared}};
}
