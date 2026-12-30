import {buildContributionSchedule} from './agreement-contributions.mjs';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(v/100);
export const PRODUCT_CSS=`
.twpk-product{box-sizing:border-box;background:#fff;color:#20252a;font:11pt/1.5 Arial,sans-serif;padding:14mm 16mm;overflow-wrap:anywhere;break-before:page}
.twpk-product header{border-bottom:2px solid #008cff;padding-bottom:3mm;margin-bottom:5mm}
.twpk-product .brand{color:#003b80;font-weight:bold;letter-spacing:2px}
.twpk-product h2{font-size:22pt;margin:2mm 0;color:#080c10}
.twpk-product .draft{color:#a00050;font-weight:bold;border-left:3px solid #ff0080;padding-left:3mm}
.twpk-product h3,.twpk-product dt{color:#003b80;break-after:avoid;font-weight:bold}
.twpk-product dl{margin:0}
.twpk-product .field{padding:3mm 0;border-bottom:1px solid #c8d6df}
.twpk-product dd{margin:1mm 0 0;white-space:pre-wrap;orphans:2;widows:2}
`;
export function renderProductSchedule(d,s){
 if(!d||d.status!=='draft'||d.signatureEligible!==false||typeof d.documentRef!=='string'||!/^[A-Z0-9][A-Z0-9-]*-D[0-9]{3,6}$/.test(d.documentRef))throw Error('Invalid draft document');
 if(!s||s.status!=='draft'||s.signatureEligible!==false)throw Error('Draft schedule required');
 const k=buildContributionSchedule(s).inKind;
 const row=(label,value)=>'<div class="field"><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
 const modes={fixed:'Fixed in-kind commitment',variable:'Variable in-kind support — no fixed overall commitment',none:'No in-kind contribution applicable',unconfirmed:'In-kind arrangements to be confirmed'};
 const categories={clothing:'Clothing and merchandise',equipment:'Equipment',product:'Products and supplies',service:'Services',discount:'Discounts',other:'Other contributions'};
 const items=k.items.map((p,i)=>'<h3>Contribution '+(i+1)+'</h3><dl>'+row('Category',categories[p.category])+row('Description',p.description)+row('Agreed valuation',p.valuationPence===null?'Not agreed':money(p.valuationPence))+row('Delivery arrangements',p.delivery||'Not specified')+row('Individual conditions',p.conditions||'Not specified')+'</dl>').join('');
 return '<section class="twpk-product" aria-label="Draft product and service contribution schedule"><header><div class="brand">TEAM WOLFPACK</div><h2>Product and service contribution schedule</h2><div class="draft">DRAFT — NOT YET SIGNED</div></header><dl>'+row('Document reference',d.documentRef)+row('Commitment type',modes[k.mode])+row('General contribution conditions',k.conditions||'Not specified')+'</dl>'+(items||'<p>No individual contributions specified in this draft.</p>')+'<p>Unagreed valuations are not zero valuations. Listed valuations do not establish cash payment obligations or verify delivery. Discounts and services are subject to the expressly agreed conditions.</p><p class="draft">Subject to review and agreement. Not eligible for signing.</p></section>';
}
