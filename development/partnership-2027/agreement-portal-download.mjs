// Browser-only. Supply a trusted configured endpoint and current authenticated session.
export function bindAgreementDownload(button,{endpoint,getSession,onError=()=>{}}){
 if(!(button instanceof HTMLButtonElement))throw Error('Invalid download control');
 const target=new URL(endpoint,location.href);
 if(target.protocol!=='https:'||target.username||target.password||target.search||target.hash)throw Error('Invalid endpoint');
 let active=null,enabled=false,disposed=false;
 button.disabled=true;
 async function download(){
  if(!enabled||disposed||active)return;
  const controller=new AbortController();active=controller;button.disabled=true;
  try{
   const session=await getSession();
   if(controller.signal.aborted)return;
   const {idToken,token,agreementRef}=session;
   if(!idToken||!/^[a-f0-9]{64}$/.test(token)||!/^[A-Z0-9-]{1,80}$/.test(agreementRef))throw Error('Document unavailable');
   const response=await fetch(target,{method:'POST',headers:{Authorization:'Bearer '+idToken,'Content-Type':'application/json'},body:JSON.stringify({agreementRef,token,disposition:'attachment'}),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
   if(!response.ok||response.headers.get('content-type')?.split(';')[0]!=='application/pdf')throw Error('Document unavailable');
   const name=response.headers.get('content-disposition')?.match(/^attachment; filename="([A-Z0-9-]+-R[0-9]+\.pdf)"$/)?.[1];
   if(!name||!name.startsWith(agreementRef+'-R'))throw Error('Document unavailable');
   const blob=await response.blob();
   if(blob.size<5||blob.size>25*1024*1024||await blob.slice(0,5).text()!=='%PDF-')throw Error('Document unavailable');
   if(controller.signal.aborted||!enabled||disposed)return;
   const url=URL.createObjectURL(blob);
   try{const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);try{a.click();}finally{a.remove();}}
   finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}
  }catch{if(!controller.signal.aborted)onError('Document unavailable');}
  finally{active=null;button.disabled=!enabled||disposed;}
 }
 button.addEventListener('click',download);
 return Object.freeze({setEnabled(value){enabled=value===true&&!disposed;if(!enabled)active?.abort();button.disabled=!enabled||!!active;},dispose(){disposed=true;enabled=false;active?.abort();button.disabled=true;button.removeEventListener('click',download);}});
}
