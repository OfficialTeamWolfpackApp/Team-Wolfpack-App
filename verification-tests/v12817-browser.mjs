import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname} from 'node:path';
const root=process.cwd(),html=await readFile('admin-partnership-ledger.html','utf8');
const server=createServer(async(req,res)=>{try{const p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+'/'))throw Error();const mime={'.html':'text/html','.mjs':'text/javascript','.png':'image/png','.webp':'image/webp'};res.setHeader('Content-Type',mime[extname(p)]||'application/octet-stream');res.end(await readFile(p))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true});
try{
 await mkdir('acceptance-artifacts',{recursive:true});
 const page=await browser.newPage();
 const origin='http://127.0.0.1:'+server.address().port;
 await page.route('**/*',async route=>{if(!route.request().url().startsWith(origin+'/'))return route.abort();if(route.request().url()===origin+'/harness.html')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'});return route.continue()});
 await page.goto(origin+'/harness.html');
 const draw=html.slice(html.indexOf('async function drawCertificate('),html.indexOf('async function drawReceipt('));
 const pdf=html.slice(html.indexOf('async function pdfPage('),html.indexOf('let book=new Map()'));
 const output=await page.evaluate(async({draw,pdf})=>{
 const {default:qr}=await import('/assets-code/qr.mjs');
 const {PACKAGES}=await import('/development/partnership-2027/ledger.mjs');
 const run=new Function('qr','PACKAGES',draw+'\n'+pdf+'\nreturn {drawCertificate,pdfPage}')(qr,PACKAGES);
 const a={name:'Simulated brand',programme:'brand',packageId:'2027-elite-brand-partner',start:'2026-09-23',end:'',agreementStatus:'active_verbal'};
 const texts=[],original=CanvasRenderingContext2D.prototype.fillText;
 CanvasRenderingContext2D.prototype.fillText=function(t,...args){texts.push(t);return original.call(this,t,...args)};
 const canvas=await run.drawCertificate(a,'TWP-CERT-TEST','a'.repeat(32));
 document.body.append(canvas);canvas.style.width='100%';
 const blob=await run.pdfPage(canvas,true);
 return {texts,bytes:Array.from(new Uint8Array(await blob.arrayBuffer())),width:canvas.width,height:canvas.height};
 },{draw,pdf});
 assert(output.texts.includes('ACTIVE VERBAL AGREEMENT'));
 assert(output.texts.includes('TEST ONLY — NOT VALID'));
 assert(output.texts.includes('This certificate does not confirm payment.'));
 assert(output.texts.some(t=>t.includes('Ongoing')));
 assert.equal(output.width,3368);assert.equal(output.height,2380);
 const bytes=Buffer.from(output.bytes);assert(bytes.subarray(0,8).toString().startsWith('%PDF-1.4'));
 await writeFile('acceptance-artifacts/verbal-certificate-TEST-ONLY.pdf',bytes);
 await page.screenshot({path:'acceptance-artifacts/certificate.png',fullPage:true});
 console.log('PASS: actual certificate canvas, verbal wording, PDF generation');
 // Exercise the actual production agreement-row rendering loop, not hard-coded labels.
 const rowSource=html.slice(html.indexOf('$("agreementRows").replaceChildren();for(const a of ledger.agreements)'),html.indexOf(' $("paymentRows").replaceChildren();for(const t of ledger.transactions)'));
 assert(rowSource.startsWith('$("agreementRows").replaceChildren()'));
 const labels=await page.evaluate(async source=>{
 const {PACKAGES}=await import('/development/partnership-2027/ledger.mjs');
 const table=document.createElement('table'),body=table.createTBody();document.body.append(table);
 const ledger={agreements:['2027-official-brand-partner','2027-elite-brand-partner'].map((packageId,i)=>({id:'TEST-'+i,name:'Simulated brand '+i,packageId,cashPence:5000,cashCommitmentType:'variable',agreementStatus:'active_verbal',durationType:'ongoing',end:''})),transactions:[]};
 const $=()=>body,figures=()=>({received:5000,outstanding:0,paymentStatus:'Paid',renewal:'Not due',review:'Not due'}),value=()=> 'all',money=n=>String(n),cell=(r,t)=>r.insertCell().textContent=t,action=(r,t)=>cell(r,t),book=new Map(),today='2026-12-30';
 new Function(' with representative content; no Firebase or admin session.
 const styles=[...html.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>/g)].map(m=>m[0]).join('');
 const section=html.match(/<section class="panel"><h2>Agreements and renewal queue[\s\S]*?<\/section>/)[0];
 await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+styles+'<main><header>'+html.match(/<h1 class="ledgerHero packLedgerHero">[\s\S]*?<\/h1>/)[0]+'</header>'+section+'</main>');
 await page.locator('.packLedgerHero img').evaluate(async img=>{await img.decode();assertImage(img);function assertImage(i){if(!i.naturalWidth)throw Error('Header logo failed')}});
 assert(await page.locator('#agreementScrollHint').isVisible());
 await page.locator('#agreementRows').evaluate(el=>{const row=el.insertRow();for(const v of ['TEST — Simulated brand','Elite Brand Partner','£50.00','£50.00','£0.00','Paid','Ongoing · No expiry · Review 2027-09-23','Edit','Agreement PDF','Preview PDF','Review draft']){const c=row.insertCell();if(['Edit','Agreement PDF','Preview PDF','Review draft'].includes(v)){const b=document.createElement('button');b.textContent=v;c.append(b)}else c.textContent=v}});
 for(const width of [1440,1024,768,390,320]){
 await page.setViewportSize({width,height:900});
 const metrics=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth,table:document.querySelector('.table-wrap').scrollWidth,wrap:document.querySelector('.table-wrap').clientWidth,button:document.querySelector('#agreementRows button').getBoundingClientRect().height}));
 assert(metrics.page<=metrics.viewport+1,JSON.stringify(metrics));assert(metrics.button>=44);assert(metrics.table>=metrics.wrap);
 await page.screenshot({path:'acceptance-artifacts/table-'+width+'.png',fullPage:true});
 assert(await page.locator('.packLedgerHeading').isVisible());
 console.log('PASS: header, scroll guidance and static agreement table '+width+'px');
 }
 const endpoint='https://europe-west1-team-wolfpack-app.cloudfunctions.net/verifyCertificate';
 await page.unroute('**/*');
 await page.route('**/*',async route=>{
 const url=route.request().url();
 if(url===endpoint)return route.fulfill({json:{status:'Active',serial:'TWP-CERT-TEST',level:'Elite Brand Partner',start:'2026-09-23',end:'',agreementType:'Active verbal agreement'}});
 if(url.startsWith(origin+'/'))return route.continue();
 return route.abort();
 });
 for(const width of [1440,768,390,320]){
 await page.setViewportSize({width,height:900});
 await page.goto(origin+'/verify.html#'+'a'.repeat(32));
 await page.waitForFunction(()=>document.querySelector('#status').textContent==='Active');
 assert((await page.locator('#details').innerText()).includes('Ongoing · No fixed expiry'));
 assert((await page.locator('#details').innerText()).includes('Active verbal agreement'));
 assert(await page.locator('main img').evaluate(async img=>{await img.decode();return img.naturalWidth>0}));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:'acceptance-artifacts/verify-'+width+'.png',fullPage:true});
 console.log('PASS: mocked public verification '+width+'px');
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
,'ledger','figures','value','money','cell','action','book','today','PACKAGES',source)($,ledger,figures,value,money,cell,action,book,today,PACKAGES);
 const result=[...body.rows].map(r=>r.cells[1].textContent);
 ledger.agreements[0].packageId='2027-elite-brand-partner';
 new Function(' with representative content; no Firebase or admin session.
 const styles=[...html.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>/g)].map(m=>m[0]).join('');
 const section=html.match(/<section class="panel"><h2>Agreements and renewal queue[\s\S]*?<\/section>/)[0];
 await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+styles+'<main><header>'+html.match(/<h1 class="ledgerHero packLedgerHero">[\s\S]*?<\/h1>/)[0]+'</header>'+section+'</main>');
 await page.locator('.packLedgerHero img').evaluate(async img=>{await img.decode();assertImage(img);function assertImage(i){if(!i.naturalWidth)throw Error('Header logo failed')}});
 assert(await page.locator('#agreementScrollHint').isVisible());
 await page.locator('#agreementRows').evaluate(el=>{const row=el.insertRow();for(const v of ['TEST — Simulated brand','Elite Brand Partner','£50.00','£50.00','£0.00','Paid','Ongoing · No expiry · Review 2027-09-23','Edit','Agreement PDF','Preview PDF','Review draft']){const c=row.insertCell();if(['Edit','Agreement PDF','Preview PDF','Review draft'].includes(v)){const b=document.createElement('button');b.textContent=v;c.append(b)}else c.textContent=v}});
 for(const width of [1440,1024,768,390,320]){
 await page.setViewportSize({width,height:900});
 const metrics=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth,table:document.querySelector('.table-wrap').scrollWidth,wrap:document.querySelector('.table-wrap').clientWidth,button:document.querySelector('#agreementRows button').getBoundingClientRect().height}));
 assert(metrics.page<=metrics.viewport+1,JSON.stringify(metrics));assert(metrics.button>=44);assert(metrics.table>=metrics.wrap);
 await page.screenshot({path:'acceptance-artifacts/table-'+width+'.png',fullPage:true});
 assert(await page.locator('.packLedgerHeading').isVisible());
 console.log('PASS: header, scroll guidance and static agreement table '+width+'px');
 }
 const endpoint='https://europe-west1-team-wolfpack-app.cloudfunctions.net/verifyCertificate';
 await page.unroute('**/*');
 await page.route('**/*',async route=>{
 const url=route.request().url();
 if(url===endpoint)return route.fulfill({json:{status:'Active',serial:'TWP-CERT-TEST',level:'Elite Brand Partner',start:'2026-09-23',end:'',agreementType:'Active verbal agreement'}});
 if(url.startsWith(origin+'/'))return route.continue();
 return route.abort();
 });
 for(const width of [1440,768,390,320]){
 await page.setViewportSize({width,height:900});
 await page.goto(origin+'/verify.html#'+'a'.repeat(32));
 await page.waitForFunction(()=>document.querySelector('#status').textContent==='Active');
 assert((await page.locator('#details').innerText()).includes('Ongoing · No fixed expiry'));
 assert((await page.locator('#details').innerText()).includes('Active verbal agreement'));
 assert(await page.locator('main img').evaluate(async img=>{await img.decode();return img.naturalWidth>0}));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:'acceptance-artifacts/verify-'+width+'.png',fullPage:true});
 console.log('PASS: mocked public verification '+width+'px');
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
,'ledger','figures','value','money','cell','action','book','today','PACKAGES',source)($,ledger,figures,value,money,cell,action,book,today,PACKAGES);
 result.push(body.rows[0].cells[1].textContent);table.remove();return result;
 },rowSource);
 assert.deepEqual(labels,['Official Brand Partner','Elite Brand Partner','Elite Brand Partner']);
 console.log('PASS: actual agreement row package mapping and rerender');
 // Render static agreement table with representative content; no Firebase or admin session.
 const styles=[...html.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>/g)].map(m=>m[0]).join('');
 const section=html.match(/<section class="panel"><h2>Agreements and renewal queue[\s\S]*?<\/section>/)[0];
 await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+styles+'<main><header>'+html.match(/<h1 class="ledgerHero packLedgerHero">[\s\S]*?<\/h1>/)[0]+'</header>'+section+'</main>');
 await page.locator('.packLedgerHero img').evaluate(async img=>{await img.decode();assertImage(img);function assertImage(i){if(!i.naturalWidth)throw Error('Header logo failed')}});
 assert(await page.locator('#agreementScrollHint').isVisible());
 await page.locator('#agreementRows').evaluate(el=>{const row=el.insertRow();for(const v of ['TEST — Simulated brand','Elite Brand Partner','£50.00','£50.00','£0.00','Paid','Ongoing · No expiry · Review 2027-09-23','Edit','Agreement PDF','Preview PDF','Review draft']){const c=row.insertCell();if(['Edit','Agreement PDF','Preview PDF','Review draft'].includes(v)){const b=document.createElement('button');b.textContent=v;c.append(b)}else c.textContent=v}});
 for(const width of [1440,1024,768,390,320]){
 await page.setViewportSize({width,height:900});
 const metrics=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth,table:document.querySelector('.table-wrap').scrollWidth,wrap:document.querySelector('.table-wrap').clientWidth,button:document.querySelector('#agreementRows button').getBoundingClientRect().height}));
 assert(metrics.page<=metrics.viewport+1,JSON.stringify(metrics));assert(metrics.button>=44);assert(metrics.table>=metrics.wrap);
 await page.screenshot({path:'acceptance-artifacts/table-'+width+'.png',fullPage:true});
 assert(await page.locator('.packLedgerHeading').isVisible());
 console.log('PASS: header, scroll guidance and static agreement table '+width+'px');
 }
 const endpoint='https://europe-west1-team-wolfpack-app.cloudfunctions.net/verifyCertificate';
 await page.unroute('**/*');
 await page.route('**/*',async route=>{
 const url=route.request().url();
 if(url===endpoint)return route.fulfill({json:{status:'Active',serial:'TWP-CERT-TEST',level:'Elite Brand Partner',start:'2026-09-23',end:'',agreementType:'Active verbal agreement'}});
 if(url.startsWith(origin+'/'))return route.continue();
 return route.abort();
 });
 for(const width of [1440,768,390,320]){
 await page.setViewportSize({width,height:900});
 await page.goto(origin+'/verify.html#'+'a'.repeat(32));
 await page.waitForFunction(()=>document.querySelector('#status').textContent==='Active');
 assert((await page.locator('#details').innerText()).includes('Ongoing · No fixed expiry'));
 assert((await page.locator('#details').innerText()).includes('Active verbal agreement'));
 assert(await page.locator('main img').evaluate(async img=>{await img.decode();return img.naturalWidth>0}));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:'acceptance-artifacts/verify-'+width+'.png',fullPage:true});
 console.log('PASS: mocked public verification '+width+'px');
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
