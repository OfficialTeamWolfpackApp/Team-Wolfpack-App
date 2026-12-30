import {buildContributionSchedule} from './agreement-contributions.mjs';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(v/100);
const date=v=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(v+'T00:00:00Z'));
export const FINANCIAL_CSS=`
.twpk-financial{box-sizing:border-box;background:#fff;color:#20252a;font:11pt/1.5 Arial,sans-serif;padding:14mm 16mm;overflow-wrap:anywhere;break-before:page}
.twpk-financial header{border-bottom:2px solid #008cff;padding-bottom:3mm;margin-bottom:5mm}
.twpk-financial .brand{color:#003b80;font-weight:bold;letter-spacing:2px}
.twpk-financial h2{font-size:22pt;margin:2mm 0;color:#080c10}
.twpk-financial .draft{color:#a00050;font-weight:bold;border-left:3px solid #ff0080;padding-left:3mm}
.twpk-financial h3,.twpk-financial dt{color:#003b80;break-after:avoid;font-weight:bold}
.twpk-financial dl{margin:0}
.twpk-financial .field{padding:3mm 0;border-bottom:1px solid #c8d6df}
.twpk-financial dd{margin:1mm 0 0;white-space:pre-wrap;orphans:2;widows:2}
`;
export function renderFinancialSchedule(d,s){
 if(!d||d.status!=='draft'||d.signatureEligible!==false||typeof d.documentRef!=='string'||! /^[A-Z0-9][A-Z0-9-]*-D[0-9]{3,6}$/.test(d.documentRef))throw Error('Invalid draft document');
 if(!s||s.status!=='draft'||s.signatureEligible!==false)throw Error('Draft schedule required');
 const x=buildContributionSchedule(s),c=x.cash;
 const row=(label,value)=>'<div class="field"><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
 const mode={fixed:'Fixed financial commitment',variable:'Variable contributions — no fixed amount agreed',none:'No financial contribution applicable',unconfirmed:'Financial arrangements to be confirmed'}[c.mode];
 const frequency={'one-off':'One-off',monthly:'Monthly',quarterly:'Quarterly',annual:'Annual',custom:'Individually agreed schedule'}[c.frequency]??'Not specified';
 return '<section class="twpk-financial" aria-label="Draft financial contribution schedule"><header><div class="brand">TEAM WOLFPACK</div><h2>Financial contribution schedule</h2><div class="draft">DRAFT — NOT YET SIGNED</div></header><dl>'+row('Document reference',d.documentRef)+'</dl><h3>Proposed future financial commitments</h3><dl>'+row('Commitment type',mode)+row('Fixed amount',c.amountPence===null?'Not applicable or not agreed':money(c.amountPence))+row('Payment frequency',frequency)+row('Specified payment dates',c.dueDates.length?c.dueDates.map(date).join('\n'):'No dates specified')+row('Additional payment conditions',c.conditions||'Not specified')+'</dl><h3>Historical contributions — separate from future commitments</h3><dl>'+row('Previously received amount',x.previouslyReceivedPence===null?'Not recorded in this draft':money(x.previouslyReceivedPence))+row('Historical contribution notes',x.previouslyReceivedNote||'Not specified')+'</dl><p>Historical amounts are provided for context only. This draft does not verify receipt, create a transaction or establish a recurring obligation from previous payments.</p><p class="draft">Subject to review and agreement. Not eligible for signing.</p></section>';
}
