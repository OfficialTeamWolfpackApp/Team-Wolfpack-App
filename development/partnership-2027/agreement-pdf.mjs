import {buildAgreementDraft} from './agreement-model.mjs';
import {COVER_CSS,renderAgreementCover} from './agreement-cover.mjs';
import {PARTICULARS_CSS,renderAgreementParticulars} from './agreement-particulars.mjs';
import {FINANCIAL_CSS,renderFinancialSchedule} from './agreement-financial-schedule.mjs';
import {PRODUCT_CSS,renderProductSchedule} from './agreement-product-schedule.mjs';
import {BENEFIT_CSS,renderBenefitSchedule} from './agreement-benefit-schedule.mjs';
import {TERMS_CSS,renderAgreementTerms} from './agreement-terms.mjs';
import {SIGNATURE_CSS,renderAgreementSignatures} from './agreement-signatures.mjs';
import {PRINT_BRANDING_CSS,buildDraftPrintBranding} from './agreement-print-branding.mjs';
// Only canonical structured drafts are accepted; no independent schedule overrides.
export function buildAgreementPrintDocument(input,{partnerDisplayName=''}={}){
 if(!input?.contributions||!input?.benefitSchedule)throw Error('Structured contribution and benefit schedules required');
 const d=buildAgreementDraft(input);
 const b=buildDraftPrintBranding(d);
 const sections=[renderAgreementCover(d,{partnerDisplayName}),renderAgreementParticulars(d),renderFinancialSchedule(d,d.contributions),renderProductSchedule(d,d.contributions),renderBenefitSchedule(d,d.benefitSchedule),renderAgreementTerms(d),renderAgreementSignatures(d)];
 const css=[COVER_CSS,PARTICULARS_CSS,FINANCIAL_CSS,PRODUCT_CSS,BENEFIT_CSS,TERMS_CSS,SIGNATURE_CSS,PRINT_BRANDING_CSS,`
 @page{size:A4 portrait;margin:14mm 10mm 18mm}
 html,body{margin:0;padding:0}
 .twpk-cover{width:100%;min-height:264mm;break-after:auto;padding:8mm 12mm;gap:3mm}
 .twpk-cover img{width:40mm;height:40mm}
 /* Integrated layout only: retain standalone component styles and all wording. */
 body>section:not(.twpk-cover){padding:6mm 9mm;line-height:1.35}
 body>section:not(.twpk-cover) header{margin-bottom:3mm;padding-bottom:2mm}
 body>section:not(.twpk-cover) h2{margin:1mm 0 2mm}
 body>section:not(.twpk-cover) h3{margin:3mm 0 1.5mm;break-after:avoid}
 body>section:not(.twpk-cover) h4{margin:2mm 0 1mm;break-after:avoid}
 body>section:not(.twpk-cover) .field{padding:1.5mm 0}
 body>section:not(.twpk-cover) dd{margin-top:.5mm}
 body>section:not(.twpk-cover) p{margin:2mm 0;orphans:2;widows:2}
 .twpk-signatures article{padding:3mm;margin:2mm 0;display:grid;grid-template-columns: minmax(0,1fr) minmax(0,1.5fr);align-items:end;column-gap:3mm}
 .twpk-signatures article h3{grid-column:1/-1}
 .twpk-signatures .line{min-height:6mm;margin-bottom:1mm}
 .twpk-signatures .signature{min-height:15mm}
  @media screen{body{max-width:190mm;margin:auto;background:#e8edf1}body>section{margin-bottom:4mm}}
 `].join('\n');
 const html='<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+d.documentRef+' — Draft agreement</title><style>'+css+'</style></head><body>'+b.watermarkHtml+sections.join('')+'</body></html>';
 return Object.freeze({draft:d,html,filename:d.documentRef+'-DRAFT.pdf',pdfOptions:Object.freeze({format:'A4',printBackground:true,displayHeaderFooter:true,headerTemplate:b.headerTemplate,footerTemplate:b.footerTemplate,margin:b.margin,preferCSSPageSize:true})});
}
