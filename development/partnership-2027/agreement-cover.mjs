// Isolated HTML print cover; no network requests, ledger writes or signature claims.
import {getDocumentTemplate} from './agreement-model.mjs';
const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(v+'T00:00:00Z'));
export const COVER_CSS=`
@page {size:A4 portrait;margin:0}
.twpk-cover{box-sizing:border-box;width:210mm;min-height:297mm;padding:12mm 16mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:4mm;color:#eef7ff;background:radial-gradient(ellipse at 0% 35%,#003b80 0%,transparent 48%),radial-gradient(ellipse at 100% 55%,#690039 0%,transparent 48%),#080c10;border:2mm solid #20252a;border-left-color:#00bfff;border-right-color:#ff0080;font-family:Arial,sans-serif;text-align:center;overflow-wrap:anywhere;break-after:page;print-color-adjust:exact;-webkit-print-color-adjust:exact}
.twpk-cover *{box-sizing:border-box}
.twpk-cover img{width:48mm;height:48mm;object-fit:contain}
.twpk-cover .brand{font-size:15pt;letter-spacing:3px;font-weight:700;color:#c8d6df}
.twpk-cover h1{font-size:27pt;line-height:1.15;margin:4mm 0;color:#eafbff;text-transform:uppercase}
.twpk-cover main{width:100%;min-width:0}
.twpk-cover .partner{font-size:22pt;font-weight:700;margin:3mm 0;overflow-wrap:anywhere}
.twpk-cover .partner.long-name{font-size:15pt;line-height:1.15;white-space:normal;word-break:break-word}
.twpk-cover .label{font-size:10pt;letter-spacing:2px;text-transform:uppercase;color:#c8d6df}
.twpk-cover dl{width:100%;margin:0;padding:5mm;border-top:1px solid #00bfff;border-bottom:1px solid #ff0080;background:#101820}
.twpk-cover dt{font-size:10pt;color:#c8d6df;margin-top:1mm}
.twpk-cover dd{font-size:12pt;margin:1mm 0 2mm}
.twpk-cover .draft{border:1px solid #ff83bd;color:#ffb5d8;padding:3mm;font-weight:700;letter-spacing:1px}
.twpk-cover footer{font-size:10pt;letter-spacing:2px;color:#eafbff}
`;
export function renderAgreementCover(d,{partnerDisplayName='',logoPath='/twpk-certificate-logo.webp'}={}){
 if(!d||d.status!=='draft'||d.signatureEligible!==false)throw new Error('Draft cover only');
 const t=getDocumentTemplate(d.packageId);
 if(d.templateRef!==t.templateRef||d.title!==t.title)throw new Error('Template mismatch');
 if(logoPath!=='/twpk-certificate-logo.webp')throw new Error('Unapproved logo path');
 if(typeof partnerDisplayName!=='string'||partnerDisplayName.length>160)throw new Error('Invalid display name');
 const name=partnerDisplayName.trim()||'Partner name to be confirmed';
 const term=d.duration.type==='ongoing'?'Ongoing · No fixed expiry':date(d.duration.end);
 const review=d.duration.review?'<dt>Review date</dt><dd>'+escape(date(d.duration.review))+'</dd>':'';
 return '<section class="twpk-cover" aria-label="Draft agreement cover"><header><img src="'+logoPath+'" alt="Team Wolfpack logo"><div class="brand">TEAM WOLFPACK</div></header><main><div class="label">Partnership agreement</div><h1>'+escape(t.title)+'</h1><div class="label">Prepared for</div><div class="partner'+(name.length>80?' long-name':'')+'">'+escape(name)+'</div></main><dl><dt>Commencement</dt><dd>'+escape(date(d.duration.start))+'</dd><dt>Duration / expiry</dt><dd>'+escape(term)+'</dd>'+review+'<dt>Document reference</dt><dd>'+escape(d.documentRef)+'</dd><dt>Revision</dt><dd>'+escape(d.revision)+'</dd></dl><div class="draft">DRAFT — NOT YET SIGNED</div><footer>ONE PACK ONE PURPOSE</footer></section>';
}
