// UI adapter only. Server must authorize every read and mutation.
export function mountAdminAgreementRegister(container,{load,open,create}){
 const doc=container.ownerDocument;
 const root=doc.createElement('section');root.setAttribute('aria-label','Contracts');
 const el=(tag,label,parent=root)=>{const n=doc.createElement(tag);n.textContent=label;parent.append(n);return n};
 el('h2','Contracts');
 el('p','Manage agreement drafts and sponsor reviews. Agreement status is separate from partnership status.');
 const add=el('button','Create agreement');add.hidden=!create;add.type='button';add.onclick=()=>create();
 const form=el('form','');form.style.cssText='display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin:16px 0';
 function field(label,tag){const l=el('label',label,form);l.style.cssText='display:grid;gap:6px;flex:1 1 180px';return el(tag,'',l)}
 const query=field('Search agreements','input');query.type='search';query.maxLength=200;
 const status=field('Agreement status','select');
 const programme=field('Programme','select');
 for(const [select,values] of [[status,['','draft','ready_for_review','sent','viewed','changes_requested','accepted_for_signing','declined','withdrawn','superseded','expired']],[programme,['','Business sponsorship','Individual supporter','Content creator','Brand partnership']]])for(const v of values){const o=el('option',v?v.replaceAll('_',' '):'All',select);o.value=v}
 const search=el('button','Search',form);search.type='submit';
 const feedback=el('p','');feedback.setAttribute('role','status');
 const list=el('div','');list.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px';
 let generation=0,disposed=false;
 async function refresh(){
  const g=++generation;list.replaceChildren();feedback.textContent='Loading agreements…';search.disabled=true;
  try{
   const rows=await load({query:query.value.trim(),status:status.value,programme:programme.value});
   if(disposed||g!==generation)return;
   if(!Array.isArray(rows))throw Error('Invalid register');
   for(const row of rows){
    const card=el('article','',list);card.style.cssText='padding:16px;border:1px solid #00bfff;border-radius:10px;overflow-wrap:anywhere';
    el('h3',row.partnerDisplayName||row.title||row.agreementRef,card);
    el('p',row.agreementRef+' · Revision '+row.revision,card);
    el('p',row.programme+' · '+row.status.replaceAll('_',' '),card);
    const button=el('button','Open agreement',card);button.type='button';button.style.minHeight='48px';button.onclick=()=>open({agreementRef:row.agreementRef,revision:row.revision});
   }
   feedback.textContent=rows.length?rows.length+' agreement(s)':'No matching agreements';
  }catch{if(!disposed&&g===generation){list.replaceChildren();feedback.textContent='Unable to load agreements. Please retry.'}}
  finally{if(!disposed&&g===generation)search.disabled=false}
 }
 form.onsubmit=e=>{e.preventDefault();void refresh()};
 for(const b of [add,search,query,status,programme])b.style.minHeight='48px';
 container.append(root);void refresh();
 return Object.freeze({refresh,dispose(){disposed=true;generation++;root.remove()}});
}
