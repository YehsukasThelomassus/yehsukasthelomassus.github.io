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
