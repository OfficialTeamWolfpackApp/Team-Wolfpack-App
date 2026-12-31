const categories=[['financial_contributions','Financial contributions'],['products_services','Products and services'],['benefits','Sponsorship benefits'],['duration','Agreement duration'],['contractual_terms','Contractual terms'],['particulars','Agreement particulars'],['other','Other']];
export function mountAmendmentForm(container,{submit,onCancel=()=>{}}){
 if(!(container instanceof HTMLElement)||typeof submit!=='function')throw Error('Invalid amendment form');
 const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
 const form=make('form'),heading=make('h2','Request agreement changes'),notice=make('p','Your request will be reviewed. It does not change or sign your agreement.');
 const rows=make('div'),status=make('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const button=(text,type='button')=>{const b=make('button',text);b.type=type;b.style.cssText='min-height:48px;max-width:100%;white-space:normal;background:#141c26;color:white;border:1px solid #00bfff;border-radius:6px;padding:10px';return b};
 const add=button('Add another change'),send=button('Submit amendment request','submit'),cancel=button('Cancel');send.style.borderColor='#ff0080';
 let active=false,disposed=false,completed=false,controller;
 form.style.cssText='display:grid;gap:12px;min-width:0;color:white;background:#080c10;padding:12px;border-radius:8px';
 rows.style.cssText='display:grid;gap:12px;min-width:0';
 const sync=()=>{add.disabled=active||completed||rows.children.length>=20;send.disabled=active||completed;for(const row of rows.children){for(const e of row.querySelectorAll('select,textarea'))e.disabled=active||completed;row.querySelector('button').disabled=active||completed||rows.children.length===1}};
 function append(){
  if(active||completed||rows.children.length>=20)return;
  const row=make('fieldset'),legend=make('legend','Requested change'),cl=make('label','Category'),dl=make('label','Describe the change'),select=make('select'),description=make('textarea'),remove=button('Remove change');
  row.style.cssText='display:grid;gap:8px;min-width:0;border:1px solid #536575;padding:10px';
  for(const [value,label] of categories){const option=make('option',label);option.value=value;select.append(option)}
  description.required=true;description.maxLength=2000;description.rows=4;
  for(const e of [select,description])e.style.cssText='display:block;width:100%;box-sizing:border-box;min-height:48px;background:#141c26;color:white;border:1px solid #536575;padding:8px;font:inherit';
  cl.append(select);dl.append(description);row.append(legend,cl,dl,remove);rows.append(row);
  remove.addEventListener('click',()=>{if(!active&&!completed&&rows.children.length>1){row.remove();sync();add.focus()}});
  sync();return select;
 }
 add.addEventListener('click',()=>append()?.focus());
 cancel.addEventListener('click',()=>{if(disposed)return;controller?.abort();dispose();onCancel()});
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(active||disposed||completed)return;
  const items=Array.from(rows.children,row=>({category:row.querySelector('select').value,description:row.querySelector('textarea').value.trim()}));
  if(items.some(i=>!i.description)){status.textContent='Describe every requested change.';return}
  if(new Set(items.map(i=>i.category+'\n'+i.description.normalize('NFC'))).size!==items.length){status.textContent='Remove duplicate requested changes.';return}
  active=true;controller=new AbortController();sync();status.textContent='Submitting request…';
  try{const result=await submit(items,{signal:controller.signal});if(disposed)return;if(result?.status!=='submitted'||!/^[a-f0-9]{32}$/.test(result.requestId))throw Error('Invalid response');completed=true;status.textContent='Amendment request submitted. Reference: '+result.requestId;}
  catch{if(!disposed)status.textContent='Submission could not be confirmed. Check your agreement status before retrying.'}
  finally{active=false;if(!disposed)sync()}
 });
 function dispose(){disposed=true;controller?.abort();form.remove()}
 form.append(heading,notice,rows,add,send,cancel,status);append();container.append(form);
 return Object.freeze({dispose});
}
