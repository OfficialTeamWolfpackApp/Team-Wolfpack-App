import {buildAgreementPrintDocument} from './agreement-pdf.mjs';
// Preview only. No ledger writes, external navigation, signing or PDF service.
export function mountAgreementPreview(container,input,options={}){
 if(!container||typeof container.replaceChildren!=='function'||!container.ownerDocument)throw Error('Preview container required');
 const document=container.ownerDocument;
 const result=buildAgreementPrintDocument(input,options);
 const wrapper=document.createElement('section');
 wrapper.setAttribute('aria-label','Draft agreement preview');
 const title=document.createElement('h2');title.textContent='Agreement preview — draft';
 const reference=document.createElement('p');reference.textContent=result.draft.documentRef+' · Not for signing';
 const note=document.createElement('p');note.textContent='Screen preview only. Printed page breaks, headers and footers may differ.';
 const frame=document.createElement('iframe');
 frame.title='Read-only sponsorship agreement draft';
 frame.setAttribute('sandbox','');
 frame.referrerPolicy='no-referrer';
 frame.style.cssText='display:block;box-sizing:border-box;width:100%;height:70vh;min-height:320px;border:1px solid #c8d6df;background:white';
 // Restrict embedded content to the existing same-origin logo and inline styles.
 const origin=document.location.origin;
 const parsedOrigin=new URL(origin);
 if(!['http:','https:'].includes(parsedOrigin.protocol)||parsedOrigin.origin!==origin)throw Error('HTTP(S) preview origin required');
 const policy="default-src 'none'; img-src "+origin+"; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
 frame.srcdoc=result.html.replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="'+policy+'">');
 const close=document.createElement('button');close.type='button';close.textContent='Close preview';
 close.addEventListener('click',()=>wrapper.remove());
 wrapper.append(title,reference,note,close,frame);
 container.replaceChildren(wrapper);
 return Object.freeze({document:result,close:()=>wrapper.remove()});
}
