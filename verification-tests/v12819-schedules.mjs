import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {AGREEMENT_CATALOGUE as C} from '../development/partnership-2027/agreement-catalogue.mjs';
import {buildAgreementDraft as build} from '../development/partnership-2027/agreement-model.mjs';
import {FINANCIAL_CSS,renderFinancialSchedule as financial} from '../development/partnership-2027/agreement-financial-schedule.mjs';
import {PRODUCT_CSS,renderProductSchedule as product} from '../development/partnership-2027/agreement-product-schedule.mjs';
const sample=()=>({cash:{mode:'variable'},inKind:{mode:'variable',items:[{category:'clothing',description:'Synthetic apparel',valuationPence:null}]},previouslyReceivedPence:5000});
const fixture=(contributions=sample(),over={})=>build({packageId:'2027-elite-brand-partner',agreementRef:'TWPK-TEST-001',revision:1,duration:{type:'ongoing',start:'2026-09-23'},particulars:{},benefits:[],contributions,...over});
const browser=await chromium.launch(),page=await browser.newPage();
async function show(d){await page.setContent('<style>@page{size:A4;margin:10mm}'+FINANCIAL_CSS+PRODUCT_CSS+'</style>'+financial(d,d.contributions)+product(d,d.contributions));return page.locator('body').innerText()}
async function check(name,fn){await fn();console.log('PASS: '+name)}
try{
await check('all 16 packages render both schedules',async()=>{for(const packageId of Object.keys(C)){const d=fixture(sample(),{packageId});assert((await show(d)).includes(d.documentRef));assert.equal(await page.locator('section').count(),2)}});
await check('historical GBP separate from future fixed amount',async()=>{await show(fixture());assert.match(await page.locator('.twpk-financial').innerText(),/£50\.00/);assert.match(await page.locator('.twpk-financial').innerText(),/no fixed amount agreed/)});
await check('fixed frequency and date',async()=>{const s=sample();s.cash={mode:'fixed',amountPence:12500,frequency:'monthly',dueDates:['2027-01-01']};const t=await show(fixture(s));for(const v of ['£125.00','Monthly','1 January 2027'])assert(t.includes(v))});
await check('unknown versus zero valuation',async()=>{const s=sample();s.inKind.items.push({category:'service',description:'Synthetic service',valuationPence:0});const t=await show(fixture(s));assert(t.includes('Not agreed'));assert(t.includes('£0.00'))});
await check('all contribution categories',async()=>{const s=sample();s.inKind.items=['clothing','equipment','product','service','discount','other'].map(category=>({category,description:category}));await show(fixture(s));assert.equal(await page.locator('.twpk-product h3').count(),6)});
await check('none and unconfirmed modes',async()=>{for(const mode of ['none','unconfirmed']){const d=fixture({cash:{mode},inKind:{mode}});await show(d);assert.equal(d.missingParticulars.includes('contributionSchedule'),mode==='unconfirmed');assert.equal(d.missingParticulars.includes('inKindSchedule'),mode==='unconfirmed')}});
await check('legacy compatibility and conflict rejection',()=>{const d=fixture(null,{particulars:{contributionSchedule:'Legacy'}});assert.equal(d.particulars.contributionSchedule,'Legacy');assert.throws(()=>fixture(sample(),{particulars:{contributionSchedule:'Legacy'}}))});
await check('term boundary validation',()=>{const s=sample();s.cash.dueDates=['2028-01-01'];assert.throws(()=>fixture(s,{duration:{type:'fixed',start:'2027-01-01',end:'2027-12-31'}}))});
await check('immutable independent snapshot',()=>{const s=sample(),d=fixture(s);s.inKind.items[0].description='Changed';assert.equal(d.contributions.inKind.items[0].description,'Synthetic apparel');assert(Object.isFrozen(d.contributions.inKind.items[0]))});
await check('draft protection',()=>{const d=fixture();for(const render of [financial,product]){assert.throws(()=>render({...d,status:'signed'},d.contributions));assert.throws(()=>render(d,{...d.contributions,signatureEligible:true}))}});
await check('HTML escaping',async()=>{const s=sample();s.cash.conditions='<script>alert(1)</script>';s.inKind.items[0].description='<img src=x>';const t=await show(fixture(s));assert(t.includes(s.cash.conditions));assert(t.includes(s.inKind.items[0].description));assert.equal(await page.locator('script,img').count(),0)});
await check('standard and long PDF evidence',async()=>{mkdirSync('artifacts/v12819-schedules',{recursive:true});await show(fixture());await page.pdf({path:'artifacts/v12819-schedules/standard.pdf',preferCSSPageSize:true,printBackground:true});const s=sample();s.inKind.items=Array.from({length:12},(_,i)=>({category:'product',description:'Long contribution '+i+' '+ 'W'.repeat(1800)}));await show(fixture(s));for(const el of await page.locator('section').all())assert(await el.evaluate(e=>e.scrollWidth<=e.clientWidth+1));const pdf=await page.pdf({path:'artifacts/v12819-schedules/long.pdf',preferCSSPageSize:true,printBackground:true});assert((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length>2)});
}finally{await browser.close()}
