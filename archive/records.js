'use strict';
(async()=>{
  const el=id=>document.getElementById(id);
  const target=el('holdings'),status=el('catalogue-status');
  const https=raw=>{
    try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&u.href===raw?u.href:null}
    catch{return null}
  };
  try{
    const response=await fetch('./catalogue.json',{cache:'no-store',credentials:'omit',redirect:'error'});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(data.version!==1||!Array.isArray(data.records))throw Error();
    const entries=data.records.filter(r=>r?.state==='reviewed'&&https(r.source)&&
      ['title','performer','id','year'].every(k=>typeof r[k]==='string'&&r[k].trim()&&r[k].length<200));
    if(!entries.length)return;
    const search=el('search-record');
    el('catalogue-search').hidden=false;
    const render=()=>{
      target.replaceChildren();
      for(const row of entries){
        const name=[row.performer,row.title,row.year,row.id].join(' · ');
        if(!name.toLowerCase().includes(search.value.trim().toLowerCase()))continue;
        const li=document.createElement('li'),a=document.createElement('a');
        a.href=row.source;a.textContent=name;a.rel='noreferrer';li.append(a);
        const permitted=()=>https(row.playback)&&https(row.rights)&&row.streamApproved===true&&
          Number.isFinite(Date.parse(row.expires))&&Date.parse(row.expires)>Date.now();
        if(permitted()){
          const b=document.createElement('button'),rights=document.createElement('a');
          b.className='report';b.textContent='Load video from '+new URL(row.playback).hostname;
          rights.href=row.rights;rights.rel='noreferrer';rights.textContent='Playback terms';
          b.onclick=()=>{
            if(!permitted()){b.remove();return}
            const video=document.createElement('video');video.controls=true;video.playsInline=true;
            video.preload='none';video.src=row.playback;b.replaceWith(video);
          };
          li.append(document.createElement('br'),rights,document.createElement('br'),b);
        }
        target.append(li);
      }
      status.textContent=target.children.length+' of '+entries.length+' reviewed records. Loading a video connects to the listed host.';
    };
    search.addEventListener('input',render);render();
  }catch{status.textContent='The catalogue is unavailable. You can still browse public leads on GitHub.'}
})();
