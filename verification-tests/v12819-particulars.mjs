import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {AGREEMENT_CATALOGUE as C} from '../development/partnership-2027/agreement-catalogue.mjs';
import {buildAgreementDraft as build,getDocumentTemplate as get} from '../development/partnership-2027/agreement-model.mjs';
import {PARTICULARS_CSS,renderAgreementParticulars as render} from '../development/partnership-2027/agreement-particulars.mjs';
const browser=await chromium.launch();
const page=await browser.newPage();
const fixture=(id='2027-elite-brand-partner',over={})=>build({packageId:id,agreementRef:'TWPK-TEST-001',revision:2,duration:{type:'ongoing',start:'2026-09-23',review:'2027-09-23'},particulars:{},benefits:[],...over});
const populated=id=>Object.fromEntries(get(id).requiredParticulars.filter(k=>!['duration','benefitSchedule'].includes(k)).map(k=>[k,'Synthetic '+k]));
async function show(d){await page.setContent('<style>@page{size:A4;margin:10mm}'+PARTICULARS_CSS+'</style>'+render(d));return page.locator('.twpk-particulars').innerText()}
async function check(name,fn){await fn();console.log('PASS: '+name)}
try{
await check('all 16 packages',async()=>{for(const id of Object.keys(C))assert((await show(fixture(id))).includes(C[id].packageName))});
await check('programme-specific fields',async()=>{for(const [id,label] of [['2027-bronze','Branding permissions'],['2027-pack-member','Privacy information'],['2027-creator-connect','Content rights'],['2027-elite-brand-partner','Partnership coverage']])assert((await show(fixture(id))).includes(label))});
await check('references and revision',async()=>{const s=await show(fixture());assert(s.includes('TWPK-TEST-001-D002'));assert(s.includes('Revision'));assert(s.includes(get('2027-elite-brand-partner').templateRef))});
await check('fixed and ongoing',async()=>{assert((await show(fixture())).includes('No fixed expiry'));assert((await show(fixture(undefined,{duration:{type:'fixed',start:'2027-01-01',end:'2027-12-31'}}))).includes('31 December 2027'))});
await check('optional review',async()=>{assert((await show(fixture())).includes('23 September 2027'));assert((await show(fixture(undefined,{duration:{type:'ongoing',start:'2027-01-01'}}))).includes('Not specified'))});
await check('missing particulars',async()=>{await show(fixture());assert(await page.locator('.missing').count()>0)});
const full=fixture(undefined,{particulars:populated('2027-elite-brand-partner'),benefits:[{index:0,schedule:'Synthetic schedule'}]});
await check('populated particulars',async()=>{assert((await show(full)).includes('Required particulars populated'));assert.equal(await page.locator('.missing').count(),0)});
await check('legal parties',async()=>assert((await show(full)).includes('Synthetic legalParties')));
await check('representatives',async()=>assert((await show(full)).includes('Synthetic signingRepresentatives')));
await check('governing law',async()=>assert((await show(full)).includes('Synthetic governingLaw')));
await check('escaped HTML',async()=>{const value='<script>alert(1)</script><img src=x>';assert((await show(fixture(undefined,{particulars:{legalParties:value}}))).includes(value));assert.equal(await page.locator('script,img').count(),0)});
const long='Long contractual text '.repeat(180);
const longDraft=fixture(undefined,{particulars:{...populated('2027-elite-brand-partner'),legalParties:long}});
await check('long text wrapping',async()=>{await show(longDraft);assert((await page.locator('dd').allTextContents()).includes(long.trim()));assert(await page.locator('.twpk-particulars').evaluate(e=>e.scrollWidth<=e.clientWidth+1))});
await check('multi-page PDF',async()=>{mkdirSync('artifacts/v12819-particulars',{recursive:true});await show(longDraft);const pdf=await page.pdf({path:'artifacts/v12819-particulars/long.pdf',preferCSSPageSize:true,printBackground:true});assert((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length>1);await show(full);await page.pdf({path:'artifacts/v12819-particulars/standard.pdf',preferCSSPageSize:true,printBackground:true})});
await check('draft protection',async()=>{assert((await show(full)).includes('DRAFT — NOT YET SIGNED'));assert.throws(()=>render({...full,status:'signed'}))});
await check('template mismatch',async()=>assert.throws(()=>render({...full,templateRef:'INVALID'})));
await check('schedule separation',async()=>{const s=await show(full);assert(!s.includes('Synthetic contributionSchedule'));assert(!s.includes('Synthetic inKindSchedule'));assert(!s.includes('Synthetic schedule'))});
}finally{await browser.close()}
