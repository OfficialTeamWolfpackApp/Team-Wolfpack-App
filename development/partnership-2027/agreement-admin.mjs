import {buildAgreementDraft} from './agreement-model.mjs';
import {REVIEW_STATUSES,nextReviewStatus} from './agreement-lifecycle.mjs';
import {fingerprintAgreementPdf} from './agreement-invitation.mjs';
import {createTimedReviewInvitation,revokeReviewInvitation} from './agreement-invitation-validity.mjs';
function admin(identity,now){if(identity?.role!=='admin'||identity.emailVerified!==true||typeof identity.uid!=='string'||!identity.uid||!Number.isSafeInteger(now)||now<0)throw Error('Administrator access required')}
function binding(a){return {agreementRef:a.agreementRef,revision:a.revision,documentHash:a.documentHash,sponsorUid:a.sponsorUid}}
function match(a,b){return ['agreementRef','revision'].every(k=>a[k]===b[k])}
export function saveAdminDraft({current=null,identity,now=Date.now()},input){
 admin(identity,now);
 const draft=buildAgreementDraft(input);
 if(current&&(current.status!=='draft'||!match(current,draft)))throw Error('Draft conflict');
 return {...draft,updatedBy:identity.uid,updatedAt:now};
}
// PDF bytes must originate from the trusted canonical renderer, not a client.
// Persist the approved bytes privately before making the invitation available.
export function approveAdminDraft({current,identity,now=Date.now(),pdfBytes,sponsorUid}){
 admin(identity,now);
 if(current?.status!=='draft'||current.particularsComplete!==true||typeof sponsorUid!=='string'||!sponsorUid||sponsorUid.length>128||/[\x00-\x1f\x7f]/.test(sponsorUid))throw Error('Draft not ready');
 if(!(pdfBytes instanceof Uint8Array)||pdfBytes.length>25*1024*1024)throw Error('Invalid document');
 return {...current,status:nextReviewStatus(current.status,'approve','admin'),documentHash:fingerprintAgreementPdf(pdfBytes),sponsorUid,approvedBy:identity.uid,approvedAt:now};
}
export function issueAdminAgreement({current,identity,now=Date.now(),days=14,documentHash}){
 admin(identity,now);
 if(current?.status!=='ready_for_review'||documentHash!==current.documentHash)throw Error('Issue conflict');
 const {token,record}=createTimedReviewInvitation(binding(current),{days,now});
 return {agreement:{...current,status:nextReviewStatus(current.status,'issue','admin'),issuedBy:identity.uid,issuedAt:now},invitation:record,token};
}
export function withdrawAdminAgreement({current,invitation=null,identity,now=Date.now()}){
 admin(identity,now);
 const status=nextReviewStatus(current.status,'withdraw','admin');
 if(invitation&&Object.keys(binding(current)).some(k=>current[k]!==invitation[k]))throw Error('Invitation conflict');
 if(['sent','viewed','changes_requested','accepted_for_signing'].includes(current.status)&&!invitation)throw Error('Missing invitation');
 return {agreement:{...current,status,withdrawnBy:identity.uid,withdrawnAt:now},invitation:invitation&&invitation.revokedAt===null?revokeReviewInvitation(invitation,{actorRole:'admin',now}):invitation};
}
export function filterAdminAgreements(records,{identity,query='',status='',programme='',now=Date.now()}={}){
 admin(identity,now);
 if(!Array.isArray(records)||typeof query!=='string'||query.length>200||typeof programme!=='string'||(status&&!REVIEW_STATUSES.includes(status)))throw Error('Invalid register filter');
 const q=query.trim().toLowerCase();
 return records.filter(a=>(!status||a.status===status)&&(!programme||a.programme===programme)&&(!q||[a.agreementRef,a.title,a.partnerDisplayName,a.packageId].some(v=>typeof v==='string'&&v.toLowerCase().includes(q)))).map(a=>({agreementRef:a.agreementRef,revision:a.revision,status:a.status,programme:a.programme,packageId:a.packageId,title:a.title,partnerDisplayName:a.partnerDisplayName??'',updatedAt:a.updatedAt??null}));
}
