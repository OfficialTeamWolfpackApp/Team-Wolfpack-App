// Pure policy: administrator identity and current records must be server verified.
// Persist decisions atomically; never change the original agreement or PDF.
export function prepareAmendmentReview({agreement,request,identity,now=Date.now()}={}, {decisions}={}){
 if(identity?.role!=='admin'||identity.emailVerified!==true||typeof identity.uid!=='string'||!identity.uid)throw Error('Review denied');
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(request?.submittedAt)||now<request.submittedAt)throw Error('Invalid review time');
 if(agreement?.status!=='changes_requested'||request?.schemaVersion!==1||request.status!=='submitted'||!/^[a-f0-9]{32}$/.test(request.requestId))throw Error('Review denied');
 for(const key of ['agreementRef','revision','documentHash','sponsorUid'])if(request[key]!==agreement[key])throw Error('Review denied');
 if(!Array.isArray(request.items)||request.items.length<1||request.items.length>20||!Array.isArray(decisions)||decisions.length!==request.items.length)throw Error('Invalid decisions');
 const seen=new Set();
 const reviewed=decisions.map(d=>{
  if(!d||typeof d!=='object'||Object.keys(d).some(k=>!['index','decision','note'].includes(k))||!Number.isInteger(d.index)||d.index<0||d.index>=request.items.length||seen.has(d.index)||!['approve','reject','discuss'].includes(d.decision))throw Error('Invalid decision');
  seen.add(d.index);
  if(typeof d.note!=='string')throw Error('Invalid review note');
  const note=d.note.trim().normalize('NFC');
  if(note.length>2000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(note)||(d.decision!=='approve'&&!note))throw Error('Invalid review note');
  return Object.freeze({index:d.index,decision:d.decision,note});
 }).sort((a,b)=>a.index-b.index);
 return Object.freeze({schemaVersion:1,requestId:request.requestId,agreementRef:request.agreementRef,revision:request.revision,documentHash:request.documentHash,reviewedBy:identity.uid,reviewedAt:now,decisions:Object.freeze(reviewed),expectedRequestStatus:'submitted',nextRequestStatus:'reviewed',expectedAgreementStatus:'changes_requested'});
}
