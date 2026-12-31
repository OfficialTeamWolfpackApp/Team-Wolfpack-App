import {createHash} from 'node:crypto';
import {createInvitationToken,matchesInvitationToken} from './agreement-invitation-token.mjs';
// Trusted server inputs only. Persistence, authentication and expiry enforcement are separate.
function validateBinding({agreementRef,revision,documentHash,sponsorUid}){
 if(typeof agreementRef!=='string'||agreementRef.length>80||!/^[A-Z0-9-]+$/.test(agreementRef))throw Error('Invalid agreement reference');
 if(!Number.isInteger(revision)||revision<1||revision>999999)throw Error('Invalid revision');
 if(typeof documentHash!=='string'||documentHash.length!==64||!/^[a-f0-9]{64}$/.test(documentHash))throw Error('Invalid document hash');
 if(typeof sponsorUid!=='string'||!sponsorUid.trim()||sponsorUid.length>128||/[\x00-\x1f\x7f]/.test(sponsorUid))throw Error('Invalid sponsor identity');
 return {agreementRef,revision,documentHash,sponsorUid};
}
export function fingerprintAgreementPdf(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<5||Buffer.from(bytes.subarray(0,5)).toString('ascii')!=='%PDF-')throw Error('Invalid PDF bytes');
 return createHash('sha256').update(bytes).digest('hex');
}
export function createReviewInvitation(binding){
 const validated=validateBinding(binding);
 const {token,tokenHash}=createInvitationToken();
 return Object.freeze({token,record:Object.freeze({schemaVersion:1,...validated,tokenHash})});
}
// Binding check only: not an access grant. Caller must check authenticated UID,
// active invitation, expiry, current revision, lifecycle and revocation atomically.
export function matchesReviewInvitationBinding(record,token,binding){
 try{
 if(record?.schemaVersion!==1)return false;
 const expected=validateBinding(record),actual=validateBinding(binding);
 return Object.keys(expected).every(k=>expected[k]===actual[k])&&matchesInvitationToken(token,record.tokenHash);
 }catch{return false}
}
