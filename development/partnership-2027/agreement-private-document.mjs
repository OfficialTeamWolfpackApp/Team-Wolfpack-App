import {reviewAccess} from './agreement-review-access.mjs';
import {buildProtectedAgreementPdf} from './agreement-document-access.mjs';
const MAX_BYTES=25*1024*1024;
// Server-only. Storage reader must use privileged credentials, never public URLs.
// loadCurrent must retrieve authoritative records for the verified identity and token.
export async function retrievePrivateAgreementPdf({loadCurrent,readPrivateObject,identity,token,agreementRef,disposition='inline',clock=Date.now}){
 if(typeof agreementRef!=='string'||!/^[A-Z0-9-]{1,80}$/.test(agreementRef))throw Error('Document access denied');
 const load=async()=> {
  const records=await loadCurrent(agreementRef);
  const input={agreement:records?.agreement,invitation:records?.invitation,identity,token};
  if(input.agreement?.agreementRef!==agreementRef||!reviewAccess({...input,now:clock()}).read)throw Error('Document access denied');
  return input;
 };
 const initial=await load();
 const {revision,documentHash}=initial.agreement;
 const key='private-agreements/'+agreementRef+'/R'+revision+'/'+documentHash+'.pdf';
 const bytes=await readPrivateObject(key,{maxBytes:MAX_BYTES});
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>MAX_BYTES)throw Error('Invalid document');
 const current=await load();
 if(current.agreement.revision!==revision||current.agreement.documentHash!==documentHash)throw Error('Document access denied');
 return buildProtectedAgreementPdf(current,bytes,{disposition,now:clock()});
}
