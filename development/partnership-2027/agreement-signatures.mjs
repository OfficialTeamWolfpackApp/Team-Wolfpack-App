import {getDocumentTemplate} from './agreement-model.mjs';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const SIGNATURE_CSS=`
.twpk-signatures{box-sizing:border-box;background:white;color:#20252a;font:11pt/1.5 Arial,sans-serif;padding:14mm 16mm;break-before:page;overflow-wrap:anywhere}
.twpk-signatures header{border-bottom:2px solid #008cff;margin-bottom:5mm}
.twpk-signatures h2,.twpk-signatures h3{color:#003b80}
.twpk-signatures .draft{border-left:3px solid #ff0080;padding-left:3mm;font-weight:bold;color:#a00050}
.twpk-signatures article{break-inside:avoid;border:1px solid #c8d6df;padding:4mm;margin:4mm 0}
.twpk-signatures .line{min-height:7mm;border-bottom:1px solid #65727c;margin-bottom:2mm}
.twpk-signatures .signature{min-height:15mm}
.twpk-signatures .particulars{white-space:pre-wrap}
`;
export function renderAgreementSignatures(d){
 if(!d||d.status!=='draft'||d.signatureEligible!==false||!Number.isSafeInteger(d.revision)||d.revision<1||d.revision>999999||typeof d.agreementRef!=='string'||!/^[A-Z0-9][A-Z0-9-]{0,79}$/.test(d.agreementRef)||d.documentRef!==d.agreementRef+'-D'+String(d.revision).padStart(3,'0'))throw Error('Invalid draft document');
 const t=getDocumentTemplate(d.packageId);
 if(d.templateRef!==t.templateRef||d.templateVersion!==t.version||d.programme!==t.programme)throw Error('Template mismatch');
 const field=(label,cls='')=>'<div>'+label+'</div><div class="line '+cls+'" aria-label="'+label+' (blank)"></div>';
 const party=(title)=>'<article><h3>'+title+'</h3>'+field('Legal party name')+field('Organisation (if applicable)')+field('Representative name')+field('Position / capacity')+field('Signature','signature')+field('Date')+'</article>';
 const particular=k=>{const v=d.particulars?.[k];if(typeof v!=='string'||v.length>4000)throw Error('Invalid signing particulars');return esc(v||'To be confirmed')};
 return '<section class="twpk-signatures" aria-label="Draft acceptance and signatures"><header><strong>TEAM WOLFPACK</strong><h2>Acceptance and signatures</h2><p>Document reference: '+esc(d.documentRef)+' · Revision '+esc(d.revision)+'</p></header><p class="draft">DRAFT — NOT FOR SIGNING</p><p>Proposed acceptance declaration: each party confirms that it has reviewed the final agreed document and has authority to accept its terms. Acceptance must relate to the exact final revision.</p><h3>Proposed legal parties</h3><p class="particulars">'+particular('legalParties')+'</p><h3>Proposed signing representatives</h3><p class="particulars">'+particular('signingRepresentatives')+'</p>'+party('Team Wolfpack party')+party('Sponsor / partner party')+'<p class="draft">Illustrative blank fields only. No acceptance or signature has been recorded. Final terms and signing authority require confirmation.</p></section>';
}
