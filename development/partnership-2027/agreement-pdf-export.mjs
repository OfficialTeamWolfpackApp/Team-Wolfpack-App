import {buildAgreementPrintDocument} from './agreement-pdf.mjs';
// Server/CI adapter. Browser lifecycle and authentication belong to the caller.
// No public endpoint, ledger mutation, storage or signature capture.
export async function exportAgreementDraftPdf(browser,input,{partnerDisplayName='',logoBytes}={}){
 if(!browser||typeof browser.newContext!=='function')throw Error('Chromium browser required');
 if(!(logoBytes instanceof Uint8Array)||logoBytes.length<12||logoBytes.length>5000000||String.fromCharCode(...logoBytes.slice(0,4))!=='RIFF'||String.fromCharCode(...logoBytes.slice(8,12))!=='WEBP')throw Error('Approved WebP logo bytes required');
 const result=buildAgreementPrintDocument(input,{partnerDisplayName});
 const context=await browser.newContext({javaScriptEnabled:false,serviceWorkers:'block'});
 try{
  await context.route('**/*',async route=>{
   const url=route.request().url();
   if(url==='https://agreement.invalid/')return route.fulfill({contentType:'text/html; charset=utf-8',body:result.html,headers:{'Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"}});
   if(url==='https://agreement.invalid/twpk-certificate-logo.webp')return route.fulfill({contentType:'image/webp',body:Buffer.from(logoBytes)});
   return route.abort();
  });
  const page=await context.newPage();
  await page.goto('https://agreement.invalid/',{waitUntil:'load'});
  const logo=page.locator('.twpk-cover img');
  if(!await logo.evaluate(e=>e.complete&&e.naturalWidth>0))throw Error('Agreement logo failed to load');
  const bytes=await page.pdf(result.pdfOptions);
  if(bytes.length<1000||bytes.subarray(0,5).toString()!=='%PDF-')throw Error('Invalid PDF output');
  return {bytes,filename:result.filename,contentType:'application/pdf',documentRef:result.draft.documentRef};
 }finally{await context.close()}
}
