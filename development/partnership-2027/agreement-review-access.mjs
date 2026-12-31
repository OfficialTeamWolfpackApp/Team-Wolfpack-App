import {matchesTimedReviewInvitation} from './agreement-invitation-validity.mjs';
import {nextReviewStatus} from './agreement-lifecycle.mjs';
// Pure policy; all agreement and invitation records must be authoritative server reads.
// Identity must originate from verified authentication, never request body fields.
// Check and apply responses atomically; recheck access on every document request.
export function reviewAccess({agreement,invitation,token,identity,now=Date.now()}={}){
 const denied=Object.freeze({read:false,respond:false,recordView:false});
 if(!identity||identity.emailVerified!==true||typeof identity.uid!=='string'||!agreement)return denied;
 const status=agreement.status;
 if(!['sent','viewed','changes_requested','accepted_for_signing'].includes(status))return denied;
 if(agreement.sponsorUid!==identity.uid)return denied;
 if(!matchesTimedReviewInvitation(invitation,token,{agreementRef:agreement.agreementRef,revision:agreement.revision,documentHash:agreement.documentHash,sponsorUid:identity.uid},now))return denied;
 return Object.freeze({read:true,respond:status==='viewed',recordView:status==='sent'});
}
export function reviewResponseStatus(input,event){
 if(!['request_changes','accept_for_signing','decline'].includes(event)||!reviewAccess(input).respond)throw Error('Review response not permitted');
 return nextReviewStatus(input.agreement.status,event,'sponsor');
}
