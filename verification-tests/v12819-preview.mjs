import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const browser=await chromium.launch();
const page=await browser.newPage();
const root=new URL('../',import.meta.url);
await page.route('**/*',async r=>{
 const u=new URL(r.request().url());
 if(u.origin!=='https://preview.test')return r.abort();
 if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main id="preview"></main>'});
 if(u.pathname==='/twpk-certificate-logo.webp')return r.fulfill({contentType:'image/webp',body:readFileSync(new URL('twpk-certificate-logo.webp',root))});
 if(/^\/development\/partnership-2027\/[a-z0-9-]+\.mjs$/.test(u.pathname))return r.fulfill({contentType:'text/javascript',body:readFileSync(new URL(u.pathname.slice(1),root))});
 return r.abort();
});
mkdirSync('artifacts/v12819-preview',{recursive:true});
try{
 for(const width of [1920,1440,1024,768,390,320]){
  await page.setViewportSize({width,height:900});
  await page.goto('https://preview.test/');
  await page.evaluate(async()=>{
   const {mountAgreementPreview}=await import('/development/partnership-2027/agreement-preview.mjs');
   mountAgreementPreview(document.querySelector('main'),{packageId:'2027-elite-brand-partner',agreementRef:'TWPK-TEST-001',revision:2,duration:{type:'ongoing',start:'2026-09-23'},particulars:{},contributions:{cash:{mode:'variable'},inKind:{mode:'none'}},benefitSchedule:{benefits:[{index:0,schedule:'Agreed event'}]}},{partnerDisplayName:'Synthetic Partner'});
  });
  const frame=page.locator('iframe');
  assert.equal(await frame.getAttribute('sandbox'),'');
  assert.equal(await frame.getAttribute('referrerpolicy'),'no-referrer');
  const body=page.frameLocator('iframe').locator('body');
  await body.waitFor();
  const logo=page.frameLocator('iframe').locator('.twpk-cover img');
  await logo.evaluate(i=>i.decode());
  assert(await logo.evaluate(i=>i.naturalWidth>0));
  assert.equal(await page.frameLocator('iframe').locator('.twpk-print-watermark').evaluate(e=>getComputedStyle(e).display),'none');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'outer preview overflow');
  assert(await body.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'inner document overflow');
  await page.screenshot({path:'artifacts/v12819-preview/'+width+'.png'});
  await page.getByRole('button',{name:'Close preview'}).click();
  assert.equal(await frame.count(),0);
  console.log('PASS: responsive sandboxed preview '+width+'px');
 }
}finally{await browser.close()}
