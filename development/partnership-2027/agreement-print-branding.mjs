import {getDocumentTemplate} from './agreement-model.mjs';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const PRINT_BRANDING_CSS=`
.twpk-print-watermark{display:none}
@media print{
.twpk-print-watermark{display:block;position:fixed;inset:0;pointer-events:none;z-index:1000}
.twpk-print-watermark span{position:absolute;top:45%;left:50%;transform:translate(-50%,-50%) rotate(-32deg);font:bold 46pt Arial,sans-serif;letter-spacing:5px;color:rgba(0,59,128,.075);white-space:nowrap}
}
`;
export function buildDraftPrintBranding(d){
 if(!d||d.status!=='draft'||d.signatureEligible!==false||!Number.isSafeInteger(d.revision)||d.revision<1||d.revision>999999||typeof d.agreementRef!=='string'||!/^[A-Z0-9][A-Z0-9-]{0,79}$/.test(d.agreementRef)||d.documentRef!==d.agreementRef+'-D'+String(d.revision).padStart(3,'0'))throw Error('Invalid draft document');
 const t=getDocumentTemplate(d.packageId);
 if(d.templateRef!==t.templateRef||d.templateVersion!==t.version||d.programme!==t.programme)throw Error('Template mismatch');
 const ref=esc(d.documentRef),template=esc(t.templateRef),version=esc(t.version),revision=esc(d.revision);
 return Object.freeze({
  watermarkHtml:'<div class="twpk-print-watermark" aria-hidden="true"><span>DRAFT</span></div>',
  headerTemplate:'<div style="box-sizing:border-box;width:100%;padding:0 12mm;font:8px Arial;color:#003b80;display:flex;justify-content:space-between"><span>TEAM WOLFPACK</span><span style="color:#a00050">DRAFT — NOT FOR SIGNING</span></div>',
  footerTemplate:'<div style="box-sizing:border-box;width:100%;padding:0 12mm;font:8px Arial;color:#20252a"><div style="height:2px;background:linear-gradient(90deg,#008cff,#ff0080);margin-bottom:3px"></div><div style="display:flex;justify-content:space-between;gap:8px"><span style="overflow-wrap:anywhere;max-width:75%">'+ref+' · '+template+' v'+version+' · Revision '+revision+'</span><span style="white-space:nowrap">Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div></div>',
  margin:Object.freeze({top:'14mm',bottom:'18mm',left:'10mm',right:'10mm'})
 });
}
