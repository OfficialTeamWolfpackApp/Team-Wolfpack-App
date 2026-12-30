import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {AGREEMENT_CATALOGUE as C} from '../development/partnership-2027/agreement-catalogue.mjs';
import {buildAgreementDraft as build} from '../development/partnership-2027/agreement-model.mjs';
import {COVER_CSS,renderAgreementCover as render} from '../development/partnership-2027/agreement-cover.mjs';
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1000,height:1300}});
const logo=readFileSync(new URL('../twpk-certificate-logo.webp',import.meta.url));
await page.route('https://cover.test/**',async route=>{if(new URL(route.request().url()).pathname==='/twpk-certificate-logo.webp')await route.fulfill({contentType:'image/webp',body:logo});else await route.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'})});
await page.goto('https://cover.test/');
const fixture=(id='2027-elite-brand-partner',duration={type:'ongoing',start:'2026-09-23',review:'2027-09-23'})=>build({packageId:id,agreementRef:'TWPK-TEST-001',revision:1,duration,particulars:{},benefits:[]});
async function show(d,name){await page.setContent('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0}'+COVER_CSS+'</style></head><body>'+render(d,{partnerDisplayName:name})+'</body></html>');await page.locator('img').evaluate(i=>i.decode());}
try{
for(const id of Object.keys(C)){const d=fixture(id);await show(d,'Example Partner');assert.equal(await page.locator('h1').textContent(),d.title);assert.equal(await page.locator('.draft').textContent(),'DRAFT — NOT YET SIGNED');assert(await page.locator('img').evaluate(i=>i.naturalWidth>0));}
console.log('PASS: all 16 titles, draft banners and real logo');
await show(fixture(),'Example Partner');assert.match(await page.locator('dl').innerText(),/23 September 2026/);assert.match(await page.locator('dl').innerText(),/No fixed expiry/);assert.match(await page.locator('dl').innerText(),/23 September 2027/);
await show(fixture('2027-bronze',{type:'fixed',start:'2027-01-01',end:'2027-12-31'}),'Example Partner');assert.match(await page.locator('dl').innerText(),/31 December 2027/);assert(!/Review date/.test(await page.locator('dl').innerText()));console.log('PASS: fixed and ongoing dates');
const malicious='<img src=x onerror=alert(1)><script>alert(1)</script>';await show(fixture(),malicious);assert.equal(await page.locator('.partner').textContent(),malicious);assert.equal(await page.locator('script').count(),0);assert.equal(await page.locator('img').count(),1);console.log('PASS: escaped sponsor input');
assert.throws(()=>render({...fixture(),status:'signed'}));assert.throws(()=>render(fixture(),{logoPath:'https://example.com/logo'}));assert.throws(()=>render({...fixture(),title:'Wrong title'}));console.log('PASS: draft and template restrictions');
mkdirSync('artifacts/v12819-cover',{recursive:true});
for(const [label,name] of [['standard','Example Elite Partner'],['long','W'.repeat(160)]]){
await show(fixture(),name);
const dims=await page.locator('.twpk-cover').evaluate(el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height,scroll:el.scrollWidth,client:el.clientWidth,left:getComputedStyle(el).borderLeftColor,right:getComputedStyle(el).borderRightColor}));
assert(Math.abs(dims.w-210*96/25.4)<1);assert(dims.h<=297*96/25.4+1);assert(dims.scroll<=dims.client+1);assert.equal(dims.left,'rgb(0, 191, 255)');assert.equal(dims.right,'rgb(255, 0, 128)');
await page.locator('.twpk-cover').screenshot({path:'artifacts/v12819-cover/'+label+'.png'});
const pdf=await page.pdf({path:'artifacts/v12819-cover/'+label+'.pdf',preferCSSPageSize:true,printBackground:true});assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1,'single printed page');
console.log('PASS: '+label+' A4 cover, branding and one-page PDF');
}
}finally{await browser.close()}
