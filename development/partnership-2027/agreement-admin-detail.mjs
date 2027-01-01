// Presentation only: authenticated server must revalidate revision, role and status.
export function mountAdminAgreementDetail(container,{agreement,perform,preview,reviewOnly=false,onClose=()=>{}}){
 const d=container.ownerDocument,root=d.createElement('section');
 const el=(tag,label,parent=root)=>{const n=d.createElement(tag);n.textContent=label;parent.append(n);return n};
 el('h2',agreement.title||'Agreement details');
 el('p',agreement.agreementRef+' · Revision '+agreement.revision);
 el('p','Status: '+agreement.status.replaceAll('_',' '));
 el('p','Agreement actions do not change the existing partnership or constitute a signature.');
 const status=el('p','');status.setAttribute('role','status');
 const controls=el('div','');controls.style.cssText='display:flex;flex-wrap:wrap;gap:12px';
 let busy=false,disposed=false,completed=false;
 const buttons=[];
 const allowed={draft:[['edit','Edit draft'],['approve','Approve for review'],['withdraw','Withdraw draft']],ready_for_review:[['issue','Issue invitation'],['withdraw','Withdraw agreement']],sent:[['withdraw','Withdraw and revoke invitation']],viewed:[['withdraw','Withdraw and revoke invitation']],changes_requested:[['review','Review requested amendments'],['withdraw','Withdraw agreement']],accepted_for_signing:[['withdraw','Withdraw agreement']]};
 function button(label,fn){const b=el('button',label,controls);b.type='button';b.style.minHeight='48px';b.onclick=fn;buttons.push(b);return b}
 if(preview)button('Preview document',async()=>{if(busy||disposed||completed)return;busy=true;buttons.forEach(b=>b.disabled=true);try{await preview({agreementRef:agreement.agreementRef,revision:agreement.revision})}catch{if(!disposed)status.textContent='Preview unavailable.'}finally{busy=false;if(!disposed&&!completed)buttons.forEach(b=>b.disabled=false)}});
 const confirmation=el('label','');const check=el('input','',confirmation);check.type='checkbox';confirmation.hidden=reviewOnly;confirmation.append(d.createTextNode(' Confirm approval, issuing or withdrawal before proceeding.'));
 for(const [action,label] of allowed[agreement.status]??[])if(perform&&(!reviewOnly||action==='review'))button(label,async()=>{
  if(busy||disposed||completed)return;
  if(['approve','issue','withdraw'].includes(action)&&!check.checked){status.textContent='Confirmation required.';return}
  busy=true;buttons.forEach(b=>b.disabled=true);status.textContent='Processing…';
  try{await perform({action,agreementRef:agreement.agreementRef,revision:agreement.revision,expectedStatus:agreement.status});if(!disposed){completed=true;status.textContent='Action completed. Reopen the agreement to refresh its status.'}}
  catch{if(!disposed){completed=true;status.textContent='Unable to confirm the action. Reopen the agreement before retrying.'}}
  finally{busy=false;if(!disposed&&!completed)buttons.forEach(b=>b.disabled=false)}
 });
 const close=el('button','Close');close.type='button';close.style.minHeight='48px';close.onclick=()=>{dispose();onClose()};
 function dispose(){disposed=true;root.remove()}
 container.append(root);return Object.freeze({dispose});
}
