import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {AGREEMENT_CATALOGUE as C} from '../development/partnership-2027/agreement-catalogue.mjs';
import {buildAgreementDraft,getDocumentTemplate} from '../development/partnership-2027/agreement-model.mjs';
import {TERMS_CSS,renderAgreementTerms} from '../development/partnership-2027/agreement-terms.mjs';
const browser=await chromium.launch();
try{
const page=await browser.newPage({viewport:{width:718,height:1000}});
const groups=new Map();
for(const id of Object.keys(C)){
 const t=getDocumentTemplate(id);
 const d=buildAgreementDraft({packageId:id,agreementRef:'TWPK-TEST-001',revision:1,duration:{type:'ongoing',start:'2027-01-01'},particulars:{},benefits:[]});
 await page.setContent('<style>@page{size:A4;margin:10mm}body{margin:0}'+TERMS_CSS+'</style>'+renderAgreementTerms(d));
 const rows=await page.locator('article').evaluateAll(es=>es.map(e=>({id:e.dataset.clause,text:e.querySelector('p').textContent,heading:e.querySelector('h3').textContent})));
 assert.deepEqual(rows.map(({id,text})=>({id,text})),t.clauses.map(({id,text})=>({id,text})));
 rows.forEach((r,i)=>assert(r.heading.startsWith((i+1)+'. ')));
 assert.equal(rows.filter(r=>r.id==='package-specific').length,1);
 assert.throws(()=>renderAgreementTerms({...d,status:'signed'}));
 assert.throws(()=>renderAgreementTerms({...d,templateRef:'WRONG'}));
 assert.throws(()=>renderAgreementTerms({...d,clauses:d.clauses.map((c,i)=>i===0?{...c,text:'Modified'}:c)}));
 assert(await page.locator('.twpk-terms').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 groups.set(t.programme,(groups.get(t.programme)||0)+1);
 mkdirSync('artifacts/v12819-terms',{recursive:true});
 const pdf=await page.pdf({path:'artifacts/v12819-terms/'+id+'.pdf',preferCSSPageSize:true,printBackground:true});
 assert(pdf.length>1000);
 console.log('PASS: canonical terms, numbering, draft protection and PDF — '+id);
}
assert.equal(groups.size,4);assert([...groups.values()].every(n=>n===4));
console.log('PASS: four programmes, four packages each');
}finally{await browser.close()}
