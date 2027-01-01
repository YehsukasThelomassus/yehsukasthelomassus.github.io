'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
const catalog=JSON.parse(read('tools/projects.json'));
const home=read('index.html');
const pulse=JSON.parse(read('pulse.json'));
const repos=new Set(catalog.filter(p=>p.repo).map(p=>p.repo));
assert.deepEqual([...new Set(pulse.focus)],pulse.focus);
assert(pulse.focus.length<=3);
for(const k of ['stars','forks','releases'])assert(Number.isSafeInteger(pulse[k])&&pulse[k]>=0);
for(const f of pulse.focus)assert(catalog.some(p=>p.slug===f&&!p.paused&&p.repo));
for(const p of catalog){
  const html=read(p.slug+'/index.html');
  assert(html.includes('rel="canonical" href="https://yehsukasthelomassus.github.io/'+p.slug+'/"'));
  assert.equal(!!p.repo,html.includes('data-repo='));
  assert(!html.includes('undefined')&&!html.includes('null/')&&!html.includes('\ufffd'));
}
class El{
 constructor(ds={}){this.dataset=ds;this.events={};this.attrs={};this.style={};this.children=[];this.classList={add:k=>this[k]=true,toggle:(k,v)=>this[k]=v};}
 addEventListener(type,fn){this.events[type]=fn}
 fire(type,event={}){this.events[type](event)}
 setAttribute(name,value){this.attrs[name]=value}
 showModal(){this.open=true}
 close(){this.open=false}
 append(v){this.children.push(v)}
 replaceChildren(){this.children=[]}
 querySelector(){return this}
}
const run=async blocked=>{
 const btn=k=>Array.from(home.matchAll(new RegExp('data-'+k+'="([^"]+)"','g')),m=>new El({[k]:m[1]}));
 const cards=catalog.map(p=>Object.assign(new El({slug:p.slug,group:p.type}),{textContent:p.name}));
 const groups={'[data-filter]':btn('filter'),'[data-mode]':btn('mode'),'.card':cards,'.card[data-active="true"]':cards.filter((_,i)=>catalog[i].repo&&!catalog[i].paused)};
 const els=Object.fromEntries(['#theme','.about-link','.close','dialog','#results','#wave','#projects','#reuse','#copies','#seeds','#sole','#fresh','#clearance','#watch','#loss','#alert','#priority','#reason','#rights','#samples','#times','#chart','#example','#focus','#stars','#forks','#releases','#asof'].map(n=>[n,new El()]));
 const el=k=>els['#'+k];
 el('asof').textContent='2000-01-01';el('samples').defaultValue=el('samples').value='8 9 8 8 10 27';
 el('copies').value='2';el('seeds').value='2';
 const document={documentElement:new El(),querySelector:s=>els[s],querySelectorAll:s=>groups[s],createElement:()=>new El()};
 const data={layout:'list'};
 const localStorage={getItem:k=>{if(blocked)throw Error('disabled');return data[k]},setItem:(k,v)=>{if(blocked)throw Error('disabled');data[k]=v}};
 const fetch=async u=>{assert.equal(u,'./pulse.json');if(blocked)throw Error('offline');return {ok:true,json:async()=>pulse}};
 vm.runInNewContext(read('site.js'),{document,window:new El(),location:{hash:'#reuse'},fetch,localStorage,matchMedia:()=>({matches:!blocked})});
 await new Promise(resolve=>setImmediate(resolve));
 assert(el('reuse').open);assert.equal(el('asof').textContent,blocked?'2000-01-01':pulse.asOf);
 assert.equal(document.documentElement.js,true);
 el('theme').fire('click');assert.equal(document.documentElement.dataset.ink,'dark');el('theme').fire('click');assert.equal(document.documentElement.dataset.ink,'light');
 els['.about-link'].fire('click');assert(els.dialog.open);els['.close'].fire('click');assert(!els.dialog.open);
 assert.equal(Boolean(el('projects').list),!blocked);
 for(const c of groups['[data-filter]']){
   c.fire('click');assert.equal(cards.filter(card=>!card.hidden).length,catalog.filter(p=>c.dataset.filter==='All'||p.type===c.dataset.filter).length);
   assert.equal(c.attrs['aria-pressed'],'true');
 }
 for(const c of groups['[data-mode]']) {c.fire('click');assert.equal(el('projects').list,c.dataset.mode==='list')}
 assert.equal(!!el('wave').events.pointermove,!blocked);
 assert.equal(el('priority').textContent,'Check the copies');
 el('fresh').checked=true;el('fresh').fire('change');assert.equal(el('priority').textContent,'Urgent review');
 el('copies').value='';el('copies').fire('change');assert.equal(el('priority').textContent,'Investigate holdings');
 el('loss').fire('click');assert.match(el('alert').textContent,/One peer/);
 el('loss').fire('click');assert.match(el('alert').textContent,/No complete peer/);assert(el('loss').disabled);
 for(const [key,expr] of [['',/Catalogue facts/],['keep',/No seeding/],['share',/needs clearance/],['both',/opt in/]]){
   el('clearance').value=key;el('clearance').fire('change');assert.match(el('rights').textContent,expr);
 }
 assert.match(el('times').textContent,/p50 8 ms .*p95 27 ms .*p99 27 ms .*37.04 fps/);
 for(const s of ['0','NaN','-1','1e9','text','',Array(2049).fill(2).join(' ')]){
   el('samples').value=s;el('samples').fire('input');assert.match(el('times').textContent,/Use 1/);
 }
 el('example').fire('click');assert.equal(el('chart').children.length,6);
};
run(true).then(()=>run(false)).then(()=>console.log('Passed both online and blocked scenarios for '+catalog.length+' pages across '+repos.size+' public repositories.')).catch(e=>{console.error(e);process.exitCode=1});
