// Publish a static, offline-capable copy of the UI from a reviewed Null Search checkout.
const fs=require('node:fs'),path=require('node:path');
const studio=path.resolve(__dirname,'../null-search/studio');
const src=path.resolve(process.argv[2],'null_search/static');
const read=f=>fs.readFileSync(path.join(src,f),'utf8').replace(/\r\n/g,'\n');
const write=(f,s)=>fs.writeFileSync(path.join(studio,f),s);
fs.mkdirSync(studio,{recursive:true});
write('style.css',read('style.css')+'\n.preview{background:#1d273b;color:#fff;padding:11px 5%;font-size:14px}.preview a{color:white}\n');
const html=read('index.html').replace('/app.js','./app.js').replace('/style.css','./style.css')
  .replace('<title>',`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'"><meta name="referrer" content="no-referrer"><title>`)
  .replace('<body>',`<body><div class="preview"><a href="../">← Null Search</a> &nbsp; / &nbsp; Browser preview · Use fictional data. Install for identifiers, citations and direct AI access.</div>`)
  .replace(/<details id="metadata">[\s\S]*?<\/details>/,'<input type="hidden" id="ref"><input type="hidden" id="year"><input type="hidden" id="author"><button hidden id="lookup"></button>')
  .replace('<details><summary>Export references','<details hidden><summary>Export references')
  .replace('<details><summary>Connect a model','<details hidden><summary>Connect a model')
  .replace(' or send it to a configured model','')
  .replace("Paper Fetch · identifiers and citation details","Citation details");
let js=read('app.js').replace(/async function api\(path,body\)[\s\S]*?\n\}/,"async function api(){throw Error('Available in the installed app.')}")
.replace('session=location.hash.slice(1)',"session=''")
.replace('dirty=false;location.reload()', "dirty=false;location.href='./?empty=1'")+
"\nif(!location.search)$('demo').click();\n";
if(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(js))throw Error('Unexpected request in demo');
write('app.js',js);
const digest=f=>require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(studio,f))).digest('hex').slice(0,12);
write('index.html',html.replace('./app.js','./app.js?v='+digest('app.js')).replace('./style.css','./style.css?v='+digest('style.css')));
for(const f of ['LICENSE','NOTICE'])fs.copyFileSync(path.resolve(process.argv[2],f),path.join(studio,f));
