// Browser-only viewer. The caller supplies bytes from an authorised server response.
export function mountSponsorPdfViewer(container){
 if(!(container instanceof HTMLElement))throw Error('Invalid viewer container');
 let url=null;
 const dialog=document.createElement('dialog');
 dialog.setAttribute('aria-label','Expanded sponsorship agreement');
 dialog.style.cssText='width:96vw;max-width:1200px;height:94dvh;max-height:94dvh;padding:12px;background:#080c10;color:white;border:1px solid #00bfff;box-sizing:border-box';
 const expand=document.createElement('button');
 expand.type='button';expand.textContent='Expand agreement';
 const close=document.createElement('button');
 close.type='button';close.textContent='Close expanded agreement';
 close.style.cssText='min-height:48px;margin-bottom:8px';
 expand.style.cssText='min-height:48px;margin-bottom:8px';
 dialog.append(close);
 document.body.append(dialog);
 function restore(){
  if(url){container.append(frame);frame.style.height='clamp(360px,70vh,900px)';expand.focus();}
 }
 dialog.addEventListener('close',restore);
 close.addEventListener('click',()=>dialog.close());
 expand.addEventListener('click',()=>{
  if(!url||dialog.open)return;
  dialog.append(frame);frame.style.height='calc(100% - 60px)';
  dialog.showModal();close.focus();
 });
 const frame=document.createElement('iframe');
 frame.title='Sponsorship agreement PDF';
 frame.setAttribute('sandbox','');
 frame.referrerPolicy='no-referrer';
 frame.style.cssText='width:100%;height:clamp(360px,70vh,900px);border:0;background:white;display:block';
 const status=document.createElement('p');
 status.setAttribute('role','status');
 function clear(){
  if(dialog.open)dialog.close();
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
  container.append(expand,frame);
 }
 clear();
 return Object.freeze({show,clear,dispose(){clear();dialog.remove();container.replaceChildren();}});
}
