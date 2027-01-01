'use strict';
const doc = document.documentElement;
const $ = selector => document.querySelector(selector);
const remember = (key,value) => { try { localStorage.setItem(key,value); } catch {} };
const theme = $('#theme');
function labelTheme() {
  const title = 'Switch to ' + (doc.dataset.ink === 'dark' ? 'light' : 'dark') + ' mode';
  theme.title = title;
  theme.setAttribute('aria-label',title);
}
labelTheme();
theme.addEventListener('click', () => {
  doc.dataset.ink = doc.dataset.ink === 'dark' ? 'light' : 'dark';
  remember('ink',doc.dataset.ink);
  labelTheme();
});

const dialog = $('dialog');
$('.about-link').addEventListener('click', () => dialog.showModal());
$('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if(e.target === dialog) dialog.close(); });

const projects = $('#projects');
if (projects) {
  const controls = document.querySelectorAll('[data-filter]');
  const layouts = document.querySelectorAll('[data-mode]');
  const cards = document.querySelectorAll('.card');
  function select(group,selected) {
    for (const b of group) b.setAttribute('aria-pressed',String(b === selected));
  }
  for(const control of controls) control.addEventListener('click',()=>{
    select(controls, control);
    let count = 0;
    for (const item of cards) {
      item.hidden = control.dataset.filter !== 'All' && control.dataset.filter !== item.dataset.group;
      if (!item.hidden) count++;
    }
    $('#results').textContent = count + (count === 1 ? ' project' : ' projects') + ' shown';
  });
  const switchView = button => {
    select(layouts,button);
    projects.classList.toggle('list',button.dataset.mode==='list');
  };
  for (const button of layouts) button.addEventListener('click',()=>{
    switchView(button);
    remember('layout',button.dataset.mode);
  });
  try { if (localStorage.getItem('layout') === 'list') switchView(layouts[1]); } catch {}
  const wave = $('#wave');
  if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
    wave.addEventListener('pointermove',ev=>{
      const r=wave.getBoundingClientRect();
      wave.style.setProperty('--x',(0.5-(ev.clientY-r.top)/r.height)*17+'deg');
      wave.style.setProperty('--y',((ev.clientX-r.left)/r.width-0.5)*17+'deg');
    });
    wave.addEventListener('pointerleave',()=>wave.removeAttribute('style'));
  }
}
doc.classList.add('js');

// Public data only, requested when the visitor opens the activity check.
const check = $('.activity');
if (check) check.addEventListener('click', async () => {
  const note = $('#activity-note');
  check.disabled = true;
  note.textContent = 'Checking GitHub…';
  const cancel = new AbortController();
  const timer = setTimeout(() => cancel.abort(), 6500);
  try {
    const url = 'https://api.github.com/repos/YehsukasThelomassus/' +
      encodeURIComponent(check.dataset.repo) + '/commits?per_page=1';
    const response = await fetch(url, {credentials: 'omit', referrerPolicy: 'no-referrer', signal: cancel.signal});
    if (!response.ok) throw Error('unavailable');
    const [{commit}] = await response.json();
    const when = new Intl.DateTimeFormat('en', {dateStyle:'medium'}).format(new Date(commit.committer.date));
    const subject = commit.message.split(/\r?\n/,1)[0].trim();
    note.textContent = when + ' · ' + (subject.length > 110 ? subject.slice(0,109) + '…' : subject);
    check.textContent = 'Refresh';
  } catch {
    note.textContent = 'Couldn’t load the latest change. You can still open the commit history.';
    check.textContent = 'Try again';
  } finally {
    clearTimeout(timer);
    check.disabled = false;
  }
});

if ($('#reuse')) {
  const reveal=()=>{ if (location.hash==='#reuse') $('#reuse').open=true; };
  reveal();
  window.addEventListener('hashchange',reveal);
  // Only names from this site's own reviewed catalogue may appear.
  const cards=[...document.querySelectorAll('.card[data-active="true"]')];
  fetch('./pulse.json',{credentials:'omit',cache:'no-cache',referrerPolicy:'no-referrer'})
    .then(r=>r.ok?r.json():null).then(s=>{
      if(!s||!/^\d{4}-\d{2}-\d{2}$/.test(s.asOf)||s.asOf<$('#asof').textContent) return;
      const fields=['stars','forks','releases'];
      if(fields.some(k=>!Number.isSafeInteger(s[k])||s[k]<0)||!Array.isArray(s.focus)||s.focus.length>3||new Set(s.focus).size!==s.focus.length)return;
      const names=s.focus.map(slug=>cards.find(el=>el.dataset.slug===slug)?.querySelector('h2')?.textContent);
      if(names.some(v=>!v))return;
      for(const field of fields) $('#'+field).textContent=String(s[field]);
      $('#asof').textContent=s.asOf;
      $('#focus').textContent=names.join(' · ')||'No recent public changes';
    }).catch(()=>{ /* The HTML includes a dated fallback. */ });
}
if ($('#copies')) {
  const evaluate=()=>{
    const copies=$('#copies').value, peer=$('#seeds').value;
    const sole=$('#sole').checked, fresh=$('#fresh').checked;
    let score=copies===''?null:Number(copies)<2?2:copies==='2'||sole?1:0;
    if(fresh&&score!==null) score=Math.min(2,score+1);
    $('#priority').textContent=score===null?'Investigate holdings':['Routine review','Check the copies','Urgent review'][score];
    $('#reason').textContent=(copies===''?'Confirm how many custodians hold a copy.':Number(copies)<2?'Ask a curator about a second independent copy.':copies==='2'?'Find a third independent custodian.':'Check that a copy can be restored.')+
      (sole?' Only one upload is known.':'')+(fresh?' A rediscovery deserves a prompt check.':'');
    const clearance=$('#clearance').value;
    $('#rights').textContent=({
      keep:'An approved custodian may retain a restricted copy within the agreed terms. No seeding or public stream.',
      share:'Peer distribution can be considered within the agreed terms. Public streaming still needs clearance.',
      both:'Peer distribution and streaming are eligible within the agreed scope. Each volunteer must still opt in.'
    })[clearance]||'Catalogue facts only. Hold copying, seeding and streaming until rights are clear.';
    const watching=$('#watch').checked;
    const signal=peer===''?'Unknown availability. Request a fresh observation.':peer==='0'?'No complete peer reported. Check with the custodians.':peer==='1'?'One peer reported. Confirm the drop and check for a backup.':'Multiple peers reported. No low-seed warning.';
    $('#alert').textContent=watching?signal:'';
    $('#loss').disabled=!peer||peer==='0';
  };
  for (const id of ['copies','seeds','sole','fresh','clearance','watch']) $('#'+id).addEventListener('change',evaluate);
  $('#loss').addEventListener('click',()=>{
    const sel=$('#seeds');
    if(Number(sel.value)>0) sel.value=String(Number(sel.value)-1);
    $('#watch').checked=true;
    evaluate();
  });
  evaluate();
}
if ($('#samples')) {
  const input=$('#samples'), example=input.defaultValue;
  function show(){
    const out=$('#times'), chart=$('#chart');
    chart.replaceChildren();
    const tokens=input.value.trim().split(/[\s,]+/), values=tokens.map(Number);
    if(tokens.length>2048||tokens.some((v,i)=>!/^\d+(?:\.\d+)?$/.test(v)||values[i]<0.001||values[i]>60000)){
      out.textContent='Use 1–2,048 times from 0.001 to 60,000 ms. Separate with spaces or commas and use a decimal point.';
      return;
    }
    const a=values.slice().sort((x,y)=>x-y), n=a.length;
    const pct=p=>a[Math.ceil(n*p)-1], worst=a.slice(-Math.ceil(n*0.01));
    const low=1000*worst.length/worst.reduce((x,y)=>x+y,0);
    out.textContent='p50 '+pct(.5)+' ms · p95 '+pct(.95)+' ms · p99 '+pct(.99)+' ms · 1% low '+Number(low.toFixed(2))+' fps';
    const stride=Math.ceil(n/48);
    for(let i=0;i<n;i+=stride){
      const bar=document.createElement('i'), h=Math.max(...values.slice(i,i+stride));
      bar.style.height=(100*h/a[n-1])+'%';
      if(h>=worst[0])bar.className='slow';
      chart.append(bar);
    }
  }
  input.addEventListener('input',show);
  $('#example').addEventListener('click',()=>{input.value=example;show()});
  show();
}
