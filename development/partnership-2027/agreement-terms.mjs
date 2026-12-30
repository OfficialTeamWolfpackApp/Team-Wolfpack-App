import {getDocumentTemplate} from './agreement-model.mjs';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const TERMS_CSS=`
.twpk-terms{box-sizing:border-box;background:#fff;color:#20252a;font:11pt/1.55 Arial,sans-serif;padding:14mm 16mm;overflow-wrap:anywhere;break-before:page}
.twpk-terms header{border-bottom:2px solid #008cff;padding-bottom:3mm;margin-bottom:5mm;break-inside:avoid}
.twpk-terms .brand{color:#003b80;font-weight:bold;letter-spacing:2px}
.twpk-terms h2{font-size:22pt;margin:2mm 0;color:#080c10}
.twpk-terms .draft{color:#a00050;font-weight:bold;border-left:3px solid #ff0080;padding-left:3mm}
.twpk-terms h3{color:#003b80;font-size:13pt;margin:5mm 0 1mm;break-after:avoid}
.twpk-terms p{margin:0 0 3mm;white-space:pre-wrap;orphans:3;widows:3}
`;
export function renderAgreementTerms(d){
 if(!d||d.status!=='draft'||d.signatureEligible!==false||typeof d.documentRef!=='string'||!/^[A-Z0-9][A-Z0-9-]*-D[0-9]{3,6}$/.test(d.documentRef))throw Error('Invalid draft document');
 const t=getDocumentTemplate(d.packageId);
 if(d.templateRef!==t.templateRef||d.templateVersion!==t.version||d.programme!==t.programme)throw Error('Template mismatch');
 if(!Array.isArray(d.clauses)||d.clauses.length!==t.clauses.length||d.clauses.some((c,i)=>!c||c.id!==t.clauses[i].id||c.text!==t.clauses[i].text))throw Error('Contractual clause mismatch');
 const heading=id=>id.split('-').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
 const clauses=t.clauses.map((c,i)=>'<article data-clause="'+esc(c.id)+'"><h3>'+esc(i+1)+'. '+esc(heading(c.id))+'</h3><p>'+esc(c.text)+'</p></article>').join('');
 return '<section class="twpk-terms" aria-label="Draft contractual terms"><header><div class="brand">TEAM WOLFPACK</div><h2>Contractual terms</h2><p>'+esc(t.title)+'</p><p>Document reference: '+esc(d.documentRef)+'</p><div class="draft">DRAFT — NOT YET SIGNED</div></header>'+clauses+'<p class="draft">Subject to legal review and agreement. Not eligible for signing.</p></section>';
}
