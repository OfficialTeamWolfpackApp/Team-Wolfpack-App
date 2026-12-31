import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const root='development/partnership-2027/';
const modules={};
for(const name of ['viewer','download'])modules[name]=await readFile(root+'agreement-portal-'+name+'.mjs');
const browser=await chromium.launch();
try{
const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
const fixture='%PDF-1.7\nsynthetic browser fixture';
let mode='valid',requests=0;
await page.route('https://portal.test/**',async route=>{
 const path=new URL(route.request().url()).pathname;
 if(path==='/')return route.fulfill({contentType:'text/html',body:'<main id="viewer"></main><button id="download">Download</button>'});
 if(path==='/viewer.mjs'||path==='/download.mjs')return route.fulfill({contentType:'text/javascript',body:modules[path.slice(1,-4)]});
 if(path==='/pdf'){
 requests++;
 assert.equal(route.request().method(),'POST');
 assert.equal(route.request().headers().authorization,'Bearer fixture');
 assert.deepEqual(route.request().postDataJSON(),{agreementRef:'TWPK-TEST',token:'a'.repeat(64),disposition:'attachment'});
 if(mode==='delay'){await new Promise(r=>setTimeout(r,500));}
 try{await route.fulfill({status:mode==='denied'?403:200,contentType:'application/pdf',headers:{'Content-Disposition':'attachment; filename="TWPK-TEST-R1.pdf"'},body:fixture});}catch(e){if(mode!=='delay')throw e;}return;
 }
 return route.abort();
});
await page.goto('https://portal.test/');
await page.evaluate(async fixture=>{
 const {mountSponsorPdfViewer}=await import('/viewer.mjs');
 const {bindAgreementDownload}=await import('/download.mjs');
 window.revoked=[];const revoke=URL.revokeObjectURL.bind(URL);URL.revokeObjectURL=u=>{revoked.push(u);revoke(u)};
 window.viewer=mountSponsorPdfViewer(document.querySelector('#viewer'));
 window.bytes=new TextEncoder().encode(fixture);
 window.errors=[];
 window.control=bindAgreementDownload(document.querySelector('#download'),{endpoint:'/pdf',getSession:async()=>({idToken:'fixture',token:'a'.repeat(64),agreementRef:'TWPK-TEST'}),onError:e=>errors.push(e)});
},fixture);
const check=async(name,fn)=>{await fn();console.log('PASS: document browser '+name)};
await check('initial disabled',async()=>{assert(await page.locator('#download').isDisabled());assert.equal(await page.locator('iframe').count(),0)});
await check('invalid PDF rejected',async()=>assert(await page.evaluate(()=>{try{viewer.show(new Uint8Array(5));return false}catch{return true}})));
await check('embedded frame',async()=>{await page.evaluate(()=>viewer.show(bytes));assert.equal(await page.locator('iframe').getAttribute('sandbox'),'');assert.match(await page.locator('iframe').getAttribute('src'),/^blob:/)});
await check('expanded mobile dialog',async()=>{await page.getByRole('button',{name:'Expand agreement'}).click();assert(await page.locator('dialog').evaluate(d=>d.open&&d.getBoundingClientRect().width<=innerWidth));assert.equal(await page.locator('dialog iframe').count(),1)});
await check('close and restore',async()=>{await page.getByRole('button',{name:'Close expanded agreement'}).click();await page.waitForFunction(()=>!!document.querySelector('#viewer iframe'));assert.equal(await page.locator('dialog').evaluate(d=>d.open),false)});
await check('escape dismissal',async()=>{await page.getByRole('button',{name:'Expand agreement'}).click();await page.keyboard.press('Escape');await page.waitForFunction(()=>!!document.querySelector('#viewer iframe'));});
await check('clear revokes URL',async()=>{await page.evaluate(()=>viewer.clear());assert.equal(await page.locator('iframe').count(),0);assert.equal(await page.evaluate(()=>revoked.length),1)});
await check('authorised download',async()=>{await page.evaluate(()=>control.setEnabled(true));const pending=page.waitForEvent('download');await page.locator('#download').click();const d=await pending;assert.equal(d.suggestedFilename(),'TWPK-TEST-R1.pdf');assert.equal(await d.failure(),null);assert.equal(await readFile(await d.path(),'utf8'),fixture);await page.waitForFunction(()=>!document.querySelector('#download').disabled)});
await check('denied download',async()=>{mode='denied';await page.locator('#download').click();await page.waitForFunction(()=>errors.length===1);assert.equal(await page.evaluate(()=>errors[0]),'Document unavailable');await page.waitForFunction(()=>!document.querySelector('#download').disabled)});
await check('cancel active request',async()=>{mode='delay';const before=requests;await page.locator('#download').click();await page.waitForFunction(()=>document.querySelector('#download').disabled);await page.evaluate(()=>control.setEnabled(false));await page.waitForTimeout(700);assert(await page.locator('#download').isDisabled());assert.equal(await page.evaluate(()=>errors.length),1);assert(requests<=before+1)});
await check('dispose',async()=>{await page.evaluate(()=>{control.dispose();viewer.dispose()});assert(await page.locator('#download').isDisabled());assert.equal(await page.locator('dialog,iframe').count(),0)});
}finally{await browser.close()}
