import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {AGREEMENT_CATALOGUE as C} from '../development/partnership-2027/agreement-catalogue.mjs';
import {buildAgreementDraft} from '../development/partnership-2027/agreement-model.mjs';
import {SIGNATURE_CSS,renderAgreementSignatures} from '../development/partnership-2027/agreement-signatures.mjs';
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:718,height:1000}});
 mkdirSync('artifacts/v12819-signatures',{recursive:true});
 const draft=id=>buildAgreementDraft({packageId:id,agreementRef:'TWPK-TEST-001',revision:2,duration:{type:'ongoing',start:'2027-01-01'},particulars:{legalParties:'Example <script>bad()</script>',signingRepresentatives:'Pending confirmation'},benefits:[]});
 const show=d=>page.setContent('<style>@page{size:A4;margin:10mm}body{margin:0}'+SIGNATURE_CSS+'</style>'+renderAgreementSignatures(d));
 for(const id of Object.keys(C)){
  const d=draft(id);
  await show(d);
  assert.equal(await page.locator('article').count(),2);
  assert.equal(await page.locator('.line').count(),12);
  assert.equal(await page.locator('.signature').count(),2);
  assert((await page.locator('.line').allTextContents()).every(v=>v===''));
  assert.equal(await page.locator('script,img,input,canvas').count(),0);
  assert((await page.locator('.twpk-signatures').innerText()).includes(d.documentRef));
  assert((await page.locator('.twpk-signatures').innerText()).includes('DRAFT — NOT FOR SIGNING'));
  assert((await page.locator('.particulars').first().innerText()).includes('<script>'));
  assert(await page.locator('.twpk-signatures').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  const pdf=await page.pdf({path:'artifacts/v12819-signatures/'+id+'.pdf',preferCSSPageSize:true,printBackground:true});
  assert(pdf.length>1000);
  console.log('PASS: unsigned acceptance page and PDF — '+id);
 }
 const d=draft(Object.keys(C)[0]);
 for(const change of [{status:'signed'},{signatureEligible:true},{revision:0},{revision:3},{documentRef:'WRONG'},{templateRef:'WRONG'},{templateVersion:'WRONG'},{programme:'WRONG'},{particulars:{}}])assert.throws(()=>renderAgreementSignatures({...d,...change}));
 console.log('PASS: rejects invalid status, reference, template and particulars');
 const long=buildAgreementDraft({packageId:d.packageId,agreementRef:d.agreementRef,revision:3,duration:d.duration,particulars:{legalParties:'W'.repeat(4000),signingRepresentatives:'X'.repeat(4000)},benefits:[]});
 await show(long);
 assert(await page.locator('.twpk-signatures').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 assert((await page.pdf({path:'artifacts/v12819-signatures/long.pdf',preferCSSPageSize:true,printBackground:true})).length>1000);
 console.log('PASS: long signing particulars wrap and print');
}finally{await browser.close()}
