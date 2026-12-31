import {createReviewInvitation,matchesReviewInvitationBinding} from './agreement-invitation.mjs';
// Server clock only; caller must supply authenticated identity and authoritative records.
const DAY=86400000;
export const INVITATION_VALIDITY_DAYS=Object.freeze([1,3,7,14,30]);
function validTime(value){return Number.isSafeInteger(value)&&value>=0&&value<=8640000000000000}
export function createTimedReviewInvitation(binding,{days=14,now=Date.now()}={}){
 if(!INVITATION_VALIDITY_DAYS.includes(days)||!validTime(now)||!validTime(now+days*DAY))throw Error('Invalid invitation validity');
 const {token,record}=createReviewInvitation(binding);
 return Object.freeze({token,record:Object.freeze({...record,createdAt:now,expiresAt:now+days*DAY,revokedAt:null})});
}
export function isInvitationTimeValid(record,now=Date.now()){
 if(!record||!validTime(now)||!validTime(record.createdAt)||!validTime(record.expiresAt)||record.revokedAt!==null)return false;
 return INVITATION_VALIDITY_DAYS.includes((record.expiresAt-record.createdAt)/DAY)&&now>=record.createdAt&&now<record.expiresAt;
}
// Not an endpoint or complete access grant. Lifecycle, current revision,
// authenticated identity and atomic revocation checks remain mandatory.
export function matchesTimedReviewInvitation(record,token,binding,now=Date.now()){
 return isInvitationTimeValid(record,now)&&matchesReviewInvitationBinding(record,token,binding);
}
