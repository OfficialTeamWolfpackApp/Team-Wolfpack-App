import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const source=await readFile('development/partnership-2027/agreement-amendment-form.mjs');
const browser=await chromium.launch();
try{
const page=await browser.newPage({viewport:{width:390,height:844}});
await page.route('https://amendment.test/**',r=>r.fulfill(r.request().url().endsWith('.mjs')?{contentType:'text/javascript',body:source}:{contentType:'text/html',body:'<main></main>'}));
await page.goto('https://amendment.test/');
await page.evaluate(async()=>{const {mountAmendmentForm}=await import('/form.mjs');window.reset=()=>{window.control?.dispose();window.calls=[];window.cancelled=0;window.control=mountAmendmentForm(document.querySelector('main'),{submit:(items,{signal})=>new Promise((resolve,reject)=>{calls.push(items);window.finish=resolve;window.fail=reject;window.signal=signal}),onCancel:()=>cancelled++})};reset()});
const check=async(name,fn)=>{await fn();console.log('PASS: amendment browser '+name)};
const add=page.getByRole('button',{name:'Add another change'}),send=page.getByRole('button',{name:'Submit amendment request'}),cancel=page.getByRole('button',{name:'Cancel'}),status=page.getByRole('status'),fields=page.locator('fieldset');
await check('initial controls',async()=>{assert.equal(await fields.count(),1);assert.equal(await page.locator('option').count(),7);assert(await page.getByRole('button',{name:'Remove change'}).isDisabled());assert.equal(await page.locator('textarea').getAttribute('maxlength'),'2000')});
await check('responsive widths',async()=>{for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert(await send.evaluate(e=>e.getBoundingClientRect().height>=48))}await page.setViewportSize({width:390,height:844})});
await check('add and remove',async()=>{await add.click();assert.equal(await fields.count(),2);await page.getByRole('button',{name:'Remove change'}).last().click();assert.equal(await fields.count(),1)});
await check('maximum rows',async()=>{for(let i=1;i<20;i++)await add.click();assert.equal(await fields.count(),20);assert(await add.isDisabled());await page.evaluate(()=>reset())});
await check('blank blocked',async()=>{await page.locator('textarea').fill('   ');await send.click();assert.match(await status.textContent(),/Describe every/);assert.equal(await page.evaluate(()=>calls.length),0)});
await check('duplicate blocked',async()=>{await page.locator('textarea').fill('Same');await add.click();await page.locator('textarea').last().fill('Same');await send.click();assert.match(await status.textContent(),/duplicate/);assert.equal(await page.evaluate(()=>calls.length),0);await page.evaluate(()=>reset())});
await check('submission and double click guard',async()=>{await page.locator('select').selectOption('benefits');await page.locator('textarea').fill(' Update benefit ');await send.click();assert(await send.isDisabled());assert(await add.isDisabled());await page.locator('form').evaluate(f=>f.dispatchEvent(new Event('submit',{cancelable:true})));assert.deepEqual(await page.evaluate(()=>calls),[[{category:'benefits',description:'Update benefit'}]])});
await check('success confirmation',async()=>{await page.evaluate(()=>finish({status:'submitted',requestId:'a'.repeat(32)}));await page.waitForFunction(()=>document.querySelector('[role=status]').textContent.includes('submitted. Reference'));assert(await send.isDisabled())});
await check('failure recovery',async()=>{await page.evaluate(()=>reset());await page.locator('textarea').fill('Change');await send.click();await page.evaluate(()=>fail(Error('network')));await page.waitForFunction(()=>document.querySelector('[role=status]').textContent.includes('could not be confirmed'));assert(await send.isEnabled())});
await check('invalid response',async()=>{await send.click();await page.evaluate(()=>finish({status:'submitted',requestId:'bad'}));await page.waitForFunction(()=>document.querySelector('[role=status]').textContent.includes('could not be confirmed'));assert(await send.isEnabled())});
await check('cancel active submission',async()=>{await send.click();await cancel.click();assert.equal(await page.locator('form').count(),0);assert(await page.evaluate(()=>signal.aborted&&cancelled===1));await page.evaluate(()=>finish({status:'submitted',requestId:'a'.repeat(32)}))});
await check('dispose',async()=>{await page.evaluate(()=>{reset();control.dispose()});assert.equal(await page.locator('form').count(),0)});
}finally{await browser.close()}
