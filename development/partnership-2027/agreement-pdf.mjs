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
 @media screen{body{max-width:190mm;margin:auto;background:#e8edf1}body>section{margin-bottom:4mm}}
 `].join('\n');
 const html='<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+d.documentRef+' — Draft agreement</title><style>'+css+'</style></head><body>'+b.watermarkHtml+sections.join('')+'</body></html>';
 return Object.freeze({draft:d,html,filename:d.documentRef+'-DRAFT.pdf',pdfOptions:Object.freeze({format:'A4',printBackground:true,displayHeaderFooter:true,headerTemplate:b.headerTemplate,footerTemplate:b.footerTemplate,margin:b.margin,preferCSSPageSize:true})});
}
