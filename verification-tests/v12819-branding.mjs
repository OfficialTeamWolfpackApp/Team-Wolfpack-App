import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {AGREEMENT_CATALOGUE as C} from '../development/partnership-2027/agreement-catalogue.mjs';
import {buildAgreementDraft} from '../development/partnership-2027/agreement-model.mjs';
import {PRINT_BRANDING_CSS,buildDraftPrintBranding} from '../development/partnership-2027/agreement-print-branding.mjs';
const browser=await chromium.launch();
try{
 const page=await browser.newPage();
 mkdirSync('artifacts/v12819-branding',{recursive:true});
 const draft=id=>buildAgreementDraft({packageId:id,agreementRef:'TWPK-TEST-001',revision:7,duration:{type:'ongoing',start:'2027-01-01'},particulars:{},benefits:[]});
 for(const id of Object.keys(C)){
  const d=draft(id),b=buildDraftPrintBranding(d);
  await page.setContent('<style>body{margin:0}'+PRINT_BRANDING_CSS+'</style>'+b.watermarkHtml+'<main><p>First test page</p><p style="break-before:page">Second test page</p><p style="break-before:page">Third test page</p></main>');
  await page.emulateMedia({media:'print'});
  assert(await page.locator('.twpk-print-watermark').isVisible());
  const path='artifacts/v12819-branding/'+id+'.pdf';
  await page.pdf({path,format:'A4',printBackground:true,displayHeaderFooter:true,headerTemplate:b.headerTemplate,footerTemplate:b.footerTemplate,margin:b.margin});
  const pages=execFileSync('pdftotext',['-layout',path,'-'],{encoding:'utf8'}).split('\f').filter(p=>p.trim());
  assert.equal(pages.length,3);
  pages.forEach((p,i)=>{
   assert(p.includes('TEAM WOLFPACK'));
   assert(p.includes('DRAFT'));
   assert(p.includes(d.documentRef));
   assert(p.includes(d.templateRef));
   assert(p.includes('Revision 7'));
   assert(new RegExp('Page\\s+'+(i+1)+'\\s+of\\s+3').test(p));
  });
  console.log('PASS: three-page branded PDF and page numbering — '+id);
 }
 const d=draft(Object.keys(C)[0]);
 for(const change of [{status:'signed'},{status:'superseded'},{signatureEligible:true},{revision:8},{documentRef:'WRONG'},{templateRef:'WRONG'},{templateVersion:'WRONG'},{programme:'WRONG'}])assert.throws(()=>buildDraftPrintBranding({...d,...change}));
 console.log('PASS: print branding rejects invalid document states and identity');
}finally{await browser.close()}
