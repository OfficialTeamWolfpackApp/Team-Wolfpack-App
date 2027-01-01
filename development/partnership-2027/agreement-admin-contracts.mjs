import {mountAdminAgreementRegister} from './agreement-admin-register.mjs';
import {mountAdminAgreementDetail} from './agreement-admin-detail.mjs';
import {buildAgreementDraft} from './agreement-model.mjs';

// api is an authenticated transport. loadDraftInput returns only editable model fields.
export function mountAdminContracts(container,api){
 const doc=container.ownerDocument;
 const panel=doc.createElement('section');
 let generation=0,detail,disposed=false;
 function clear(){
  generation++;
  detail?.dispose();
  panel.replaceChildren();
 }
 function close(){
  clear();
  register.refresh();
 }
 function el(tag,text,parent=panel){
  const node=doc.createElement(tag);
  node.textContent=text;
  parent.append(node);
  return node;
 }
 function button(text,handler){
  const b=el('button',text);
  b.type='button';
  b.style.minHeight='48px';
  b.onclick=handler;
  return b;
 }
 async function show(work){
  if(disposed)return;
  clear();
  const token=generation;
  const current=()=>token===generation&&!disposed;
  el('p','Loading…');
  try{await work(current)}
  catch{
   if(!current())return;
   clear();
   el('p','Unable to verify the agreement. Reopen it to check its status.').role='alert';
   button('Close',close);
  }
 }
 function open(key){
  return show(async current=>{
   const agreement=await api.loadDetail(key);
   if(!current())return;
   if(agreement.agreementRef!==key.agreementRef||agreement.revision!==key.revision)throw Error();
   panel.replaceChildren();
   detail=mountAdminAgreementDetail(panel,{agreement,onClose:close,reviewOnly:!api.perform,preview:api.preview&&(x=>api.preview(x)),
    perform:x=>x.action==='review'?review(key):api.perform(x)});
  });
 }
 function review(key){
  return show(async current=>{
   const data=await api.loadReview(key);
   if(current())render(key,data);
  });
 }
 function render(key,data){
  clear();
  const token=generation;
  const current=()=>!disposed&&token===generation;
  el('h2',key.agreementRef+' · Revision '+key.revision+' · Requested amendments');
  const fields=data.items.map(({category,description},index)=>{
   const box=el('fieldset','');
   el('legend',(index+1)+'. '+category,box);
   el('p',description,box);
   const prior=data.decisions[index];
   if(prior)el('p','Recorded decision · '+prior.decision+' '+prior.note,box);
   if(prior&&prior.decision!=='discuss')return ()=>prior;
   const choice=el('select','',el('label','Decision ',box));
   for(const [value,label] of Object.entries({'':'Choose…',approve:'Approve',reject:'Reject',discuss:'Discuss'}))
    el('option',label,choice).value=value;
   const note=el('textarea','',el('label','Note (required for rejection or discussion) ',box));
   note.maxLength=2000;
   return ()=>({index,decision:choice.value,note:note.value.trim()});
  });
  const status=el('p','');
  status.role='status';
  let busy=false;
  function submit(label,prepare){
   const confirm=el('input','',el('label','Confirm '+label.toLowerCase()+' '));
   confirm.type='checkbox';
   const save=button(label,async()=>{
    if(!current()||busy)return;
    if(!confirm.checked){status.textContent='Confirmation required.';return}
    let payload;
    try{payload=prepare()}catch{status.textContent='Check all decisions, required notes and draft fields.';return}
    busy=true;
    save.disabled=true;
    status.textContent='Saving…';
    try{
     const next=await api.saveReview({...key,requestId:data.requestId,version:data.version,...payload});
     if(current()){render(key,next);register.refresh()}
    }catch{
     if(current())status.textContent='Unable to confirm save. Reopen the agreement before retrying.';
    }
   });
  }
  if(data.phase==='reserved'){
   status.textContent='Revision '+(key.revision+1)+' already reserved as a draft. Original agreement retained.';
  }else if(data.phase==='reviewed'){
   button('Prepare revised agreement',async e=>{
    if(!current()||busy)return;
    e.currentTarget.disabled=true;
    try{
     const source=await api.loadDraftInput(key);
     if(!current())return;
     const draft={};
     for(const name of ['packageId','duration','particulars','benefits','benefitSchedule','contributions'])
      if(source[name]!=null)draft[name]=structuredClone(source[name]);
     el('h3','Draft revision '+(key.revision+1));
     el('p','Apply approved changes below. Sponsor requests are never applied automatically.');
     function edit(object,parent){
      for(const [name,value] of Object.entries(object)){
       if(value===null||['schemaVersion','id','index','packageId','signatureEligible','status','currency'].includes(name))continue;
       if(typeof value==='object'){
        const group=el('fieldset','',parent);
        el('legend',name,group);
        edit(value,group);
       }else{
        const field=el('input','',el('label',name+' ',parent));
        field.readOnly=name==='title'&&Object.hasOwn(object,'index');
        field.type=typeof value==='number'?'number':'text';
        field.value=value;
        field.oninput=()=>{object[name]=field.type==='number'?field.valueAsNumber:field.value};
       }
      }
     }
     edit(draft,panel);
     submit('Create revised draft',()=>{
      buildAgreementDraft({...draft,agreementRef:key.agreementRef,revision:key.revision+1});
      return {action:'revise',draftInput:draft};
     });
    }catch{if(current())status.textContent='Draft unavailable. Reopen the agreement.'}
   });
  }else{
   submit('Save decisions',()=>{
    const decisions=fields.map(read=>read());
    if(decisions.some(d=>!d.decision||(d.decision!=='approve'&&!d.note)))throw Error();
    return {action:'review',decisions};
   });
  }
  button('Close',close);
 }
 const register=mountAdminAgreementRegister(container,{load:q=>api.load(q),open,create:api.create&&(()=>api.create())});
 container.append(panel);
 return {refresh:register.refresh,dispose(){disposed=true;clear();panel.remove();register.dispose()}};
}

export function contractsTransport(getToken){
 const call=async(operation,input)=>{
  const {token,proof}=await getToken();
  const response=await fetch('/api/admin/contracts',{method:'POST',redirect:'error',cache:'no-store',
   headers:{'X-Firebase-AppCheck':proof,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({operation,input})});
  if(!response.ok)throw Error('Contracts unavailable');
  return response.json();
 };
 return Object.fromEntries(['load','loadDetail','loadReview','saveReview','loadDraftInput'].map(name=>[name,input=>call(name,input)]));
}
