// Browser-only viewer. The caller supplies bytes from an authorised server response.
export function mountSponsorPdfViewer(container){
 if(!(container instanceof HTMLElement))throw Error('Invalid viewer container');
 let url=null;
 const frame=document.createElement('iframe');
 frame.title='Sponsorship agreement PDF';
 frame.setAttribute('sandbox','');
 frame.referrerPolicy='no-referrer';
 frame.style.cssText='width:100%;height:clamp(360px,70vh,900px);border:0;background:white;display:block';
 const status=document.createElement('p');
 status.setAttribute('role','status');
 function clear(){
  frame.removeAttribute('src');
  frame.remove();
  if(url){URL.revokeObjectURL(url);url=null;}
  status.textContent='Document unavailable';
  container.replaceChildren(status);
 }
 function show(bytes){
  clear();
  if(!(bytes instanceof Uint8Array)||bytes.length<5||bytes.length>25*1024*1024||String.fromCharCode(...bytes.subarray(0,5))!=='%PDF-')throw Error('Invalid PDF');
  url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
  frame.src=url;
  status.textContent='Agreement preview. If your browser cannot display this PDF, use the authorised download option when available.';
  container.append(frame);
 }
 clear();
 return Object.freeze({show,clear,dispose(){clear();container.replaceChildren();}});
}
