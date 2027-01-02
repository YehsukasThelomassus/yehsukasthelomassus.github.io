const fs = require('node:fs');
const path = require('node:path');
const src = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/\r\n/g,'\n');
const output = (file, html) => {
  const full = file.startsWith('portfolio/') ? path.join(__dirname, '..',file.substring(10)) : path.join(profile,'README.md');
  fs.mkdirSync(path.dirname(full),{recursive:true});
  fs.writeFileSync(full,html.trimEnd()+'\n','utf8');
};
const profile = process.argv[2];
if(profile && (!fs.existsSync(path.join(profile,'assets','daniel.svg')) || !fs.existsSync(path.join(profile,'README.md')))) throw Error('Expected the profile checkout as the only argument.');
const owner='YehsukasThelomassus';
const git='https://github.com/'+owner;
const origin='https://'+owner.toLowerCase()+'.github.io';
const projects=JSON.parse(src('projects.json'));
const icons=JSON.parse(src('icons.json'));
const icon=k=>`<svg class="icon ${k}" aria-hidden="true" focusable="false" viewBox="0 0 24 24">${icons[k]}</svg>`;
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const fork=p=>p.type==='Forks'?`<span>${icon('fork')} Fork</span>`:p.paused?'<span class="paused">On hiatus</span>':'';
const link=p=>p.repo?git+'/'+p.repo:null;
const version = file => require('node:crypto').createHash('sha256')
  .update(fs.readFileSync(path.join(__dirname,'..',file))).digest('hex').slice(0,12);
const shared=(s,slug,cover)=>{
 const meta=`<meta property="og:url" content="${origin}/${slug?slug+'/':''}">\n  <meta property="og:image" content="${origin}/assets/cards/${cover}.jpg">\n  <meta name="referrer" content="no-referrer">`;
 return s.replace('<meta property="og:type"',meta+'\n  <meta property="og:type"')
 .replace('../archive/records.js"', '../archive/records.js?v='+version('archive/records.js')+'"')
 .replace(/(style\.css|site\.js)"/g,(_,file)=>file+'?v='+version(file)+'"')
 .replace(/(href="\.\.?\/[^"]*?\/)index\.html"/g,'$1"')
 .replace("if (localStorage.getItem('ink') === 'dark')", "if ((localStorage.getItem('ink') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark')");
};
if(new Set(projects.map(p=>p.slug)).size!==projects.length)throw Error('Repeated slug');
for(const p of projects) if(!/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(p.slug)||(p.repo!==null&&!/^[\w.-]+$/.test(p.repo))||!/^[a-z]+$/.test(p.key))throw Error('Invalid project in catalog');
const catalogue=JSON.parse(src('../archive/catalogue.json'));
const holdings=catalogue.records.filter(r=>r.state==='reviewed');
if(new Set(holdings.map(r=>r.id)).size!==holdings.length)throw Error('Repeated record');
const entries=holdings.map(r=>{
 const link=new URL(r.source);
 if(link.protocol!=='https:'||link.username||link.password||link.href!==r.source||link.search)throw Error('Review public source');
 return '<li><a rel="noreferrer" href="'+esc(r.source)+'">'+esc(r.performer)+'</a><br>'+esc(r.title)+' · '+esc(r.year)+'<br><small>'+esc(r.institution)+' · '+esc(r.id)+'</small></li>';
}).join('');
const cards=projects.map(p=>`      <article class="card" data-slug="${p.slug}" data-active="${!!p.repo&&!p.paused&&!p.slug.includes('/')&&p.slug!=='archive'}" data-group="${p.type}">
        <a class="open" href="./${p.slug}/index.html">
          <div class="art ${p.key}" aria-hidden="true"></div>
          <div class="copy">
            <div class="meta">${esc(p.label)}${fork(p)}</div>
            <h2>${esc(p.name)}</h2>
            <p>${esc(p.blurb)}</p>
          </div>
          ${icon('right')}
        </a>
      </article>`).join('\n');
const snapshot=JSON.parse(src('../pulse.json'));
const focusNames=snapshot.focus.map(slug=>{
  const p=projects.find(p=>p.slug===slug);
  if(!p?.repo||p.paused) throw Error('Review activity for '+slug);
  return p.name;
});
const intro=src('home.html').replace('{count}',projects.length)
  .replace('{focus}',esc(focusNames.join(' · ')||'No recent public changes'))
  .replace(/{(stars|forks|releases|asOf)}/g,(_,k)=>esc(String(snapshot[k])));
output('portfolio/index.html',shared(intro+cards+'\n    </div>\n'+src('homeFoot.html'),'',projects[0].key));
for(const [i,p] of projects.entries()){
 const head=src('head.html').replaceAll('{title}',esc(p.title)).replaceAll('{description}',esc(p.intro)).replace('{slug}',p.slug).replace('{icon}',p.slug==='jazztube'?'jazztube':'star');
 const repo=link(p), next=projects[(i+1)%projects.length];
 const more=p.route==='issue'?repo+'/issues/88':p.route?`../${p.route}/index.html`:'../index.html';
 const section=p.slug==='jazztube'?src('jt.html'):`    <section class="product detail ${p.key}-page">
      <div class="pitch">
        <div class="meta">${esc(p.label)}${fork(p)}</div>
        <h1>${p.headline}<span>.</span></h1>
        <p>${esc(p.intro)}</p>
        <div class="actions">
          <a class="cta" href="${p.local||repo+p.href}">${esc(p.cta)} ${icon('arrow')}</a>
          ${!repo?'':`<a class="source" href="${repo}">${icon('github')} Source code</a>`}
        </div>
        <small>${esc(p.note)}</small>
      </div>
      <div class="art ${p.key}" aria-hidden="true"></div>
    </section>
    <section class="help" id="guide">
      <div><h2>${esc(p.section)}<span>.</span></h2>
        <p>${esc(p.guide)}</p>
        <a class="report" href="${more}">${esc(p.more)} ${icon(p.route==='issue'?'arrow':'right')}</a>
      </div>
      <div class="answers">
${p.faqs.map(([q,a],j)=>`        <details${j===0?' open':''}><summary>${esc(q)}${icon('plus')}</summary><p>${a}</p></details>`).join('\n')}
      </div>
    </section>`;
 const extra=p.key==='reel'?src('archive.html').replace('{records}',()=>entries):p.key==='pad'?src('frames.html'):p.key==='nullsearch'?src('studio.html'):'';
 const moreWork=`    <div class="after">
      <div class="updates">
        ${repo?`<a class="history" href="${repo}/commits/${p.branch||'main'}/">Commit history ${icon('arrow')}</a>
        <button class="enhanced activity" data-repo="${p.repo}" aria-controls="activity-note">Check latest change</button>
        <p id="activity-note" role="status"></p>`:'<small>Private project · Public overview only</small>'}
      </div>
      <a class="next" href="../${next.slug}/index.html"><div class="art ${next.key}" aria-hidden="true"></div><div><small>Next project</small><br>${esc(next.name)}</div>${icon('right')}</a>
    </div>\n`;
 const page=shared(head+section+'\n'+extra+moreWork+src('foot.html'),p.slug,p.key);
 const prefix='../'.repeat(p.slug.split('/').length);
 output('portfolio/'+p.slug+'/index.html',page.replace(/(href|src)="\.\.\//g,(_,attr)=>attr+'="'+prefix));
}
output('portfolio/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+['',...projects.map(p=>p.slug+'/')].map(t=>`  <url><loc>${origin}/${t}</loc></url>`).join('\n')+'\n</urlset>');
output('portfolio/robots.txt',`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml`);
const row=projects.map((p,i)=>(i&&i%6===0?'<br>\n':'')+`<a href="${origin}/${p.slug}/"><img width="${Math.floor(93/Math.min(6,projects.length))}%" src="assets/${p.key}.jpg" alt="${esc(p.name)}" title="${esc(p.name)}"></a>`).join('\n');
if(profile){
 const re=/<!-- focus:start -->[\s\S]*?<!-- focus:end -->/;
 const prior=fs.readFileSync(path.join(profile,'README.md'),'utf8').match(re);
 const template=src('profile.md').replace('{gallery}',row);
 output('profile/README.md',prior?template.replace(re,()=>prior[0]):template);
}
output('portfolio/jigsaw/index.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=../jigrem/"><link rel="canonical" href="'+origin+'/jigrem/"><title>jigREM · Jigsaw Reminiscence</title></head><body><a href="../jigrem/">Continue to jigREM</a></body></html>');

const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const pages=['index.html', ...projects.map(p=>p.slug+'/index.html')];
for (const name of pages) {
  const full=path.join(root,name), doc=fs.readFileSync(full,'utf8');
  const ids=[...doc.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,name+' has a duplicate ID');
  assert.equal((doc.match(/<h1\b/g)||[]).length,1,name+' needs one main heading');
  for(const [,url] of doc.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if(url.startsWith('https://')) continue;
    if(url.startsWith('#')) {assert(ids.includes(url.slice(1)),name+' has no '+url);continue}
    const file=path.resolve(path.dirname(full),url.split(/[?#]/)[0]);
    assert(file===root||file.startsWith(root+path.sep),name+' points outside the site');
    assert(fs.existsSync(file),name+' links to a missing file '+url);
    if(fs.statSync(file).isDirectory()) {
      const filePath=path.join(file,'index.html');
      assert(fs.existsSync(filePath),url+' has no index');
      if(url.includes('#'))assert(fs.readFileSync(filePath,'utf8').includes('id="'+url.split('#')[1]+'"'),url+' is missing its target');
    }
  }
  if(name==='index.html') {
    assert.equal((doc.match(/<article\b/g)||[]).length,projects.length);
    for(const p of projects) assert(doc.includes('data-filter="'+p.type+'"'),p.type+' needs a filter');
  }
}
for(const p of projects) {
  assert(fs.existsSync(path.join(root,'assets','cards',p.key+'.jpg')),p.name+' needs a preview card');
  if(profile)assert(fs.existsSync(path.join(profile,'assets',p.key+'.jpg')),p.name+' needs a thumbnail');
}
console.log(pages.length+' pages checked. All local links resolve.');
