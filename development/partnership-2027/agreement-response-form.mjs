// Mount only after authoritative review access is established.
export function mountAgreementResponseForm(container,{action,submit,onCancel=()=>{}}){
 if(!(container instanceof HTMLElement)||!['accept_for_signing','decline'].includes(action)||typeof submit!=='function')throw Error('Invalid response form');
 const decline=action==='decline';
 const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
 const form=make('form'),heading=make('h2',decline?'Decline agreement':'Accept agreement for signing');
 form.style.cssText='display:grid;gap:12px;min-width:0;padding:12px;background:#080c10;color:white;border-radius:8px';
 const notice=make('p',decline?'Declining ends review of this revision. It does not cancel an existing partnership.':'You are confirming that you wish to proceed to signing. This is not an electronic signature.');
 const label=make('label'),confirm=make('input');confirm.type='checkbox';confirm.required=true;
 label.append(confirm,document.createTextNode(decline?' I confirm that I wish to decline this agreement.':' I confirm that I wish to proceed to signing this agreement.'));
 const reasonLabel=make('label','Reason for declining (optional)'),reason=make('textarea');reason.maxLength=2000;reason.rows=4;reason.style.cssText='display:block;width:100%;box-sizing:border-box;background:#141c26;color:white;border:1px solid #536575;padding:8px;font:inherit';reasonLabel.append(reason);
 const button=(text,type)=>{const b=make('button',text);b.type=type;b.style.cssText='min-height:48px;max-width:100%;white-space:normal;background:#141c26;color:white;border:1px solid #00bfff;border-radius:6px;padding:10px';return b};
 const send=button(decline?'Confirm decline':'Confirm acceptance','submit'),cancel=button('Cancel','button'),status=make('p');send.style.borderColor=decline?'#ff6688':'#ff0080';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 let active=false,completed=false,disposed=false,controller;
 const sync=()=>{send.disabled=active||completed||!confirm.checked;confirm.disabled=active||completed;reason.disabled=active||completed};
 confirm.addEventListener('change',sync);
 function dispose(){disposed=true;controller?.abort();form.remove()}
 cancel.addEventListener('click',()=>{if(!disposed){dispose();onCancel()}});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(disposed||active||completed||!confirm.checked)return;
  active=true;controller=new AbortController();sync();status.textContent='Submitting response…';
  try{
   const result=await submit({action,confirmed:true,...(decline?{reason:reason.value.trim()}: {})},{signal:controller.signal});
   if(disposed)return;
   if(result?.status!==(decline?'declined':'accepted_for_signing')||!/^[a-f0-9]{32}$/.test(result.responseId))throw Error('Invalid response');
   completed=true;status.textContent=(decline?'Agreement declined.':'Agreement accepted for signing. No signature has been recorded.')+' Reference: '+result.responseId;
  }catch{if(!disposed)status.textContent='Response could not be confirmed. Check your agreement status before retrying.'}
  finally{active=false;if(!disposed)sync()}
 });
 form.append(heading,notice);if(decline)form.append(reasonLabel);form.append(label,send,cancel,status);sync();container.append(form);
 return Object.freeze({dispose});
}
