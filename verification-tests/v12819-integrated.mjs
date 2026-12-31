import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import {AGREEMENT_CATALOGUE as C} from '../development/partnership-2027/agreement-catalogue.mjs';
import {buildAgreementPrintDocument as build} from '../development/partnership-2027/agreement-pdf.mjs';
import {exportAgreementDraftPdf as pdf} from '../development/partnership-2027/agreement-pdf-export.mjs';
const logoBytes=readFileSync(new URL('../twpk-certificate-logo.webp',import.meta.url));
const fixture=packageId=>({packageId,agreementRef:'TWPK-TEST-001',revision:2,duration:{type:'ongoing',start:'2026-09-23'},particulars:{},contributions:{cash:{mode:'variable'},inKind:{mode:'variable',items:[{category:'clothing',description:'Synthetic apparel'}]},previouslyReceivedPence:5000},benefitSchedule:{benefits:[{index:0,schedule:'Agreed event'}],customBenefits:[]}});
const browser=await chromium.launch();
mkdirSync('artifacts/v12819-integrated',{recursive:true});
try{
 for(const id of Object.keys(C)){
  const input=fixture(id),options={partnerDisplayName:'Synthetic Partner',logoBytes};
  const doc=build(input,options);
  assert.equal(doc.draft.signatureEligible,false);
  const out=await pdf(browser,input,options);
  assert.equal(out.filename,'TWPK-TEST-001-D002-DRAFT.pdf');
  const path='artifacts/v12819-integrated/'+id+'.pdf';
  writeFileSync(path,out.bytes);
  const pages=execFileSync('pdftotext',['-layout',path,'-'],{encoding:'utf8'}).split('\f').filter(p=>p.trim());
  assert(pages.length>=7);
  const all=pages.join(' ').replace(/\s+/g,' ');
  for(const label of ['Synthetic Partner','Partnership particulars','Financial contribution schedule','Product and service contribution schedule','Partnership benefits schedule','Synthetic apparel','£50.00','Agreed event'])assert(all.includes(label),label);
  pages.forEach((p,i)=>{assert(p.includes(out.documentRef));assert(new RegExp('Page\\s+'+(i+1)+'\\s+of\\s+'+pages.length).test(p));});
  console.log('PASS: integrated agreement PDF '+id+' ('+pages.length+' pages)');
 }
 const input=fixture(Object.keys(C)[0]);
 assert.throws(()=>build({...input,contributions:null}));
 assert.throws(()=>build({...input,benefitSchedule:null}));
 assert.throws(()=>build({...input,benefits:[{index:0}]}));
 await assert.rejects(()=>pdf(browser,input,{logoBytes:new Uint8Array(12)}));
 console.log('PASS: integrated schedule conflicts and invalid logo rejected');
}finally{await browser.close()}
