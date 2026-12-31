import {reviewAccess} from './agreement-review-access.mjs';
import {fingerprintAgreementPdf} from './agreement-invitation.mjs';
// Server-only response builder. Caller must verify identity and read authoritative
// current agreement/invitation records and private bytes. Never accept these from clients.
// Recheck access against current records immediately before sending the response.
export function buildProtectedAgreementPdf(input,bytes,{disposition='inline',now=Date.now()}={}){
 if(!['inline','attachment'].includes(disposition))throw Error('Invalid document disposition');
 if(!reviewAccess({...input,now}).read)throw Error('Document access denied');
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>25*1024*1024)throw Error('Invalid document');
 const body=Buffer.from(bytes);
 if(fingerprintAgreementPdf(body)!==input.agreement.documentHash)throw Error('Document access denied');
 const filename=input.agreement.agreementRef+'-R'+input.agreement.revision+'.pdf';
 return {body,headers:Object.freeze({
 'Content-Type':'application/pdf',
 'Content-Disposition':disposition+'; filename="'+filename+'"',
 'Cache-Control':'private, no-store, max-age=0',
 'Pragma':'no-cache',
 'X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'no-referrer',
 'X-Robots-Tag':'noindex, nofollow, noarchive'
 })};
}
