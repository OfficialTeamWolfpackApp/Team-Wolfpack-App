import {currentRole} from './team-roles-v101.js';
// One listener per page. Keep the original markup available for resets and offline use.
export function connectProfile(database,ref,onValue,path){
  const find = selector => document.querySelector(selector);
  const fields = Array.from(document.querySelectorAll('.profile-box .info-row'),row=>{
    const key=row.querySelector('.label').textContent.trim().toLowerCase();
    const node=row.querySelector('.value');
    return {key,node,original:node.textContent.trim()};
  }).filter(({key})=>['name','team','role','representing'].includes(key));
  const bio=find('.about-card');
  const originalBio=bio.cloneNode(true);
  const normalize=text=>text.replace(/\s+/g,' ').trim();
  const clean=value=>typeof value==='string'?value.trim():'';

  function asset(img,placeholder){
    const original=img.getAttribute('src')||'';
    const source=img.closest('picture')?.querySelector('source');
    const srcset=source?.getAttribute('srcset');
    const banner=img.closest('.profile-banner,.richard-profile-banner');
    let revision=0;
    function show(file){
      if(source){
        if(file===original && srcset)source.setAttribute('srcset',srcset);
        else source.removeAttribute('srcset');
      }
      img.onerror=()=>show(file!==original?original:'');
      if(file)img.src=file;
      else {img.onerror=null;img.removeAttribute('src')}
      img.style.display=file?'block':'none';
      if(placeholder)placeholder.style.display=file?'none':'flex';
      if(banner)banner.hidden=!file;
    }
    return value=>{
      const file=clean(value),token=++revision;
      if(!file||file===original||!/^[\w-]+(?:\/[\w-]+)*\.(?:png|jpe?g|webp|gif)$/i.test(file)||
        (path==='profiles/mrs-wolfie'&&/\.gif$/i.test(file))){
        show(original);return;
      }
      const probe=new Image();
      probe.onload=()=>{if(token===revision)show(file)};
      probe.onerror=()=>{if(token===revision)show(original)};
      probe.src=file;
    };
  }
  const photo=find('.profile-photo');
  const setPhoto=asset(photo,find('.photo-placeholder'));
  const banner=find('.profile-banner img,.richard-profile-banner img');
  const setBanner=asset(banner);
  function render(data={}){
    const values={};
    for(const {key,node,original} of fields){
      let value=clean(data?.[key]);
      // Old editor could mistake Richard's BOXING row for REPRESENTING.
      if(path==='teamMembers/richard-davies'&&key==='representing'&&value==='Former Midlands Champion')value='';
      if(key==='role')value=currentRole(path.split('/').pop(),value,original);
      node.textContent=values[key]=value||original;
    }
    find('.photo-name').textContent=values.name;
    find('.photo-team').textContent=[values.team,values.role].join(' • ');
    photo.alt=values.name;
    banner.alt=values.name+' profile banner';
    setPhoto(data?.photo);
    setBanner(data?.banner);
    const text=clean(data?.biography);
    if(!text||normalize(text)===normalize(originalBio.textContent)){
      bio.replaceChildren(...originalBio.cloneNode(true).childNodes);
    }else{
      bio.replaceChildren(...text.split(/\n\s*\n/).map(part=>{
        const p=document.createElement('p');
        p.style.whiteSpace='pre-line';p.textContent=part;return p;
      }));
    }
  }
  render();
  onValue(ref(database,path),snapshot=>render(snapshot.val()),()=>render());
}
