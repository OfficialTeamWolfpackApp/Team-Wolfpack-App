import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const html=await readFile('development/partnership-2027/sponsor-review-portal.html');
const logo=await readFile('twpk-certificate-logo.webp');
const dir='verification-artifacts/v12819-portal';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
for(const width of [1920,1440,1024,768,430,390,320]){
 const page=await browser.newPage({viewport:{width,height:1000}});
 await page.route('**/*',async route=>{
 const path=new URL(route.request().url()).pathname;
 if(path==='/development/partnership-2027/sponsor-review-portal.html')return route.fulfill({contentType:'text/html',body:html});
 if(path==='/twpk-certificate-logo.webp')return route.fulfill({contentType:'image/webp',body:logo});
 return route.abort();
 });
 await page.goto('https://portal.test/development/partnership-2027/sponsor-review-portal.html');
 await page.locator('.brand img').evaluate(img=>img.decode());
 assert(await page.locator('.brand img').evaluate(img=>img.naturalWidth>0));
 assert.equal(await page.locator('button:disabled').count(),8);
 assert.equal(await page.locator('button:not(:disabled)').count(),0);
 assert.equal(await page.locator('.agreement-details dd').count(),8);
 assert((await page.locator('.agreement-details dd').allTextContents()).every(x=>x==='Not available'));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert(await page.locator('button').evaluateAll(bs=>bs.every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.height>=44})));
 assert.equal(await page.locator('.grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),width>900?2:1);
 await page.keyboard.press('Tab');
 assert.equal(await page.evaluate(()=>document.activeElement.tagName),'SUMMARY');
 await page.keyboard.press('Enter');
 assert(await page.locator('details').evaluate(el=>el.open));
 await page.keyboard.press('Enter');
 await page.screenshot({path:dir+'/portal-'+width+'.png',fullPage:true});
 await page.close();
 console.log('PASS: sponsor portal '+width+'px');
}
}finally{await browser.close()}
