import {getDocumentTemplate} from './agreement-model.mjs';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(v+'T00:00:00Z'));
const labels=Object.freeze({legalParties:'Legal contracting parties',coverage:'Partnership coverage',brandingPermissions:'Branding permissions',terminationTerms:'Termination arrangements',governingLaw:'Governing law and jurisdiction',signingRepresentatives:'Authorised signing representatives',recognitionPreferences:'Recognition preferences',deliveryTerms:'Delivery arrangements',consumerCancellationInformation:'Consumer cancellation information',privacyNotice:'Privacy information',contentRights:'Content rights',approvalProcess:'Approval process',accessPermissions:'Access permissions',existingRelationship:'Existing partnership arrangements'});
const deferred=new Set(['duration','benefitSchedule','contributionSchedule','inKindSchedule']);
export const PARTICULARS_CSS=`
.twpk-particulars{box-sizing:border-box;background:white;color:#20252a;font:11pt/1.5 Arial,sans-serif;padding:14mm 16mm;overflow-wrap:anywhere;break-before:page}
.twpk-particulars header{border-bottom:2px solid #008cff;padding-bottom:3mm;margin-bottom:5mm}
.twpk-particulars .brand{color:#003b80;font-weight:bold;letter-spacing:2px;font-size:10pt}
.twpk-particulars h2{font-size:22pt;margin:2mm 0;color:#080c10}
.twpk-particulars .draft{color:#a00050;font-weight:bold;border-left:3px solid #ff0080;padding-left:3mm}
.twpk-particulars dl{margin:0}
.twpk-particulars .field{padding:3mm 0;border-bottom:1px solid #c8d6df}
.twpk-particulars dt{font-weight:bold;color:#003b80;break-after:avoid}
.twpk-particulars dd{margin:1mm 0 0;white-space:pre-wrap;orphans:2;widows:2}
.twpk-particulars .missing{color:#a00050;font-style:italic}
.twpk-particulars h3{break-after:avoid;color:#003b80;font-size:14pt;margin:5mm 0 2mm}
`;
export function renderAgreementParticulars(d){
 if(!d||d.status!=='draft'||d.signatureEligible!==false)throw new Error('Draft particulars only');
 const t=getDocumentTemplate(d.packageId);
 if(d.templateRef!==t.templateRef||d.templateVersion!==t.version||d.title!==t.title||d.programme!==t.programme)throw new Error('Template mismatch');
 const row=(label,value,missing=false)=>'<div class="field"><dt>'+esc(label)+'</dt><dd'+(missing?' class="missing"':'')+'>'+esc(value)+'</dd></div>';
 const rows=t.requiredParticulars.filter(k=>!deferred.has(k)).map(k=>{
 if(!Object.hasOwn(labels,k))throw new Error('Unknown particular label '+k);
 const v=d.particulars[k];
 if(typeof v!=='string')throw new Error('Invalid particular '+k);
 return row(labels[k],v.trim()?v:'To be confirmed',!v.trim());
 }).join('');
 const duration=d.duration;
 const missing=d.missingParticulars.length;
 return '<section class="twpk-particulars" aria-label="Draft partnership particulars"><header><div class="brand">TEAM WOLFPACK</div><h2>Partnership particulars</h2><div class="draft">DRAFT — NOT YET SIGNED</div></header><h3>Agreement identification</h3><dl>'+row('Document reference',d.documentRef)+row('Revision',d.revision)+row('Template reference and version',t.templateRef+' / '+t.version)+row('Programme',({business:'Business sponsorship',personal:'Individual supporter',creator:'Content creator',brand:'Brand partnership'})[t.programme]??t.programme)+row('Package',t.packageName)+'</dl><h3>Partnership duration</h3><dl>'+row('Commencement',date(duration.start))+row('Duration',duration.type==='ongoing'?'Ongoing · No fixed expiry':'Fixed term')+row('Expiry',duration.type==='ongoing'?'Not applicable':date(duration.end))+row('Review date',duration.review?date(duration.review):'Not specified')+'</dl><h3>Contracting parties and programme particulars</h3><dl>'+rows+'</dl><p class="draft">'+(missing?esc(missing)+' required particulars or schedules outstanding.':'Required particulars populated; review still required.')+' Financial, product and benefit schedules are separate sections. This draft is not eligible for signing.</p></section>';
}
