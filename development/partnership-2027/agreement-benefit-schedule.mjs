import {buildBenefitSchedule} from './agreement-benefits.mjs';
import {getDocumentTemplate} from './agreement-model.mjs';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(v+'T00:00:00Z'));
export const BENEFIT_CSS=`
.twpk-benefits{box-sizing:border-box;background:white;color:#20252a;font:11pt/1.5 Arial,sans-serif;padding:14mm 16mm;overflow-wrap:anywhere;break-before:page}
.twpk-benefits header{border-bottom:2px solid #008cff;padding-bottom:3mm;margin-bottom:5mm}
.twpk-benefits .brand{color:#003b80;font-weight:bold;letter-spacing:2px}
.twpk-benefits h2{font-size:22pt;margin:2mm 0;color:#080c10}
.twpk-benefits .draft{color:#a00050;font-weight:bold;border-left:3px solid #ff0080;padding-left:3mm}
.twpk-benefits h3,.twpk-benefits h4,.twpk-benefits dt{color:#003b80;break-after:avoid}
.twpk-benefits dl{margin:0}
.twpk-benefits .field{padding:2mm 0;border-bottom:1px solid #c8d6df}
.twpk-benefits dt{font-weight:bold}
.twpk-benefits dd{margin:1mm 0 0;white-space:pre-wrap;orphans:2;widows:2}
`;
export function renderBenefitSchedule(d,s){
 if(!d||d.status!=='draft'||d.signatureEligible!==false||typeof d.documentRef!=='string'||!/^[A-Z0-9][A-Z0-9-]*-D[0-9]{3,6}$/.test(d.documentRef))throw Error('Invalid draft document');
 const t=getDocumentTemplate(d.packageId);
 if(d.templateRef!==t.templateRef||d.templateVersion!==t.version)throw Error('Template mismatch');
 if(!s||s.status!=='draft'||s.signatureEligible!==false||s.packageId!==d.packageId)throw Error('Invalid draft benefit schedule');
 const x=buildBenefitSchedule(d.packageId,s.benefits,s.customBenefits);
 const row=(label,value)=>'<div class="field"><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
 const frequencies={'one-off':'One-off',weekly:'Weekly',monthly:'Monthly',quarterly:'Quarterly',annual:'Annual','per-event':'Per event',custom:'Custom arrangement'};
 const entry=(b,i)=>'<h4>'+esc(i+1)+'. '+esc(b.title)+'</h4><dl>'+ (b.id?row('Custom reference',b.id):'')+row('Description',b.description||'Not specified')+row('Responsible party',b.responsibleParty||'To be confirmed')+row('Quantity',b.quantity??'Not specified')+row('Frequency',frequencies[b.frequency]??'Not specified')+row('Delivery date',b.deliveryDate?date(b.deliveryDate):'Not specified')+row('Delivery method',b.deliveryMethod||'Not specified')+row('Delivery schedule',b.schedule||'To be confirmed')+row('Conditions',b.conditions||'Not specified')+row('Additional notes',b.notes||'Not specified')+'</dl>';
 return '<section class="twpk-benefits" aria-label="Draft sponsorship benefits"><header><div class="brand">TEAM WOLFPACK</div><h2>Partnership benefits schedule</h2><div class="draft">DRAFT — NOT YET SIGNED</div></header><dl>'+row('Document reference',d.documentRef)+row('Package',t.packageName)+'</dl><p>Only benefits expressly selected or separately negotiated are included in this proposed schedule. Unselected catalogue benefits are not commitments.</p><h3>Selected package benefits</h3>'+(x.benefits.map(entry).join('')||'<p>No standard benefits selected.</p>')+'<h3>Additional negotiated benefits</h3>'+(x.customBenefits.map(entry).join('')||'<p>No additional benefits specified.</p>')+'<p class="draft">Subject to review and agreement. Not eligible for signing.</p></section>';
}
