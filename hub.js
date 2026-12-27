'use strict';
const $=id=>document.getElementById(id), J=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}};
const K={jar:'coin_jar_365_v1',todo:'luxury_todo_pwa_v1',notes:'luxury_notes_vault_v1',hook:'master_gsheet_webhook_v1',sheet:'master_expense_sheet_url'};
const names={home:'Overview',savings:'365 savings',tasks:'To-Do',notes:'Notes',finance:'Rupee Rush',settings:'Settings and backup'};
const MULT={inr1:1,inr10:10,usd1:1,usd001:.01};
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
function el(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}

/* Only the open app stays loaded, so it always reads the latest saved data. Rupee Rush stays loaded to keep sending. */
function navigate(v){if(!names[v])return;
 document.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id==='view-'+v));
 document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view===v));
 document.querySelectorAll('iframe[data-src]').forEach(f=>{const mine=f.closest('.view').id==='view-'+v;
  if(mine){if(f.getAttribute('src')!==f.dataset.src)f.src=f.dataset.src}else if(f.hasAttribute('src')&&!f.dataset.src.includes('rupee'))f.removeAttribute('src'),f.replaceWith(f.cloneNode())});
 $('page-title').textContent=names[v];history.replaceState(null,'','#'+v);if(v==='home')refresh();scrollTo(0,0)}

async function expenses(){try{
 const state=await Store.kvGet('state'),list=((state&&state.entries)||[]).map(Core.entryFromRow),ids=new Set(list.map(x=>x.id));
 (await Store.queueAll()).forEach(x=>{if(!ids.has(x.id))list.push(x)});return list}catch{return[]}}
const jar=()=>{const s=J(K.jar,{});return{...s,filled:s.filled||{},mult:MULT[s.scale]||1,sym:String(s.scale||'').startsWith('usd')?'$':'₹'}};
const money=(n,s='₹')=>s+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2});

let spend=[];
async function refresh(){
 spend=await expenses();const s=jar(),t=J(K.todo,{}).tasks||[],n=J(K.notes,{}).notes||[],coins=Object.keys(s.filled),month=today().slice(0,7);
 $('saving-count').textContent=money(coins.reduce((a,c)=>a+c*s.mult,0),s.sym);$('saving-sub').textContent=coins.length+' of 365 coins';
 $('task-count').textContent=t.filter(x=>x.completed).length+' / '+t.length;$('note-count').textContent=n.length;
 $('spend-total').textContent=money(spend.filter(x=>x.when.startsWith(month)).reduce((a,x)=>a+Number(x.amount),0));
 const box=$('linked');box.replaceChildren();
 t.filter(x=>x.linkedBox&&!s.filled[x.linkedBox]).forEach(x=>{const row=el('div',null,'row'),b=el('button','Mark coin saved','launch');
  row.append(el('span',`${x.completed?'Done':'Open'}: ${x.title} (box ${x.linkedBox}, ${money(x.linkedBox*s.mult,s.sym)})`),b);
  b.onclick=()=>{if(!confirm(`Have you put ${money(x.linkedBox*s.mult,s.sym)} aside?`))return;const now=J(K.jar,{});now.filled={...now.filled,[x.linkedBox]:today()};localStorage.setItem(K.jar,JSON.stringify(now));refresh()};box.append(row)});
 if(!box.children.length)box.append(el('p','No unsaved linked boxes. Add a box number to a task in To-Do.'));
 const body=$('report');body.replaceChildren();
 for(let i=0;i<6;i++){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);const m=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,tr=el('tr');
  [d.toLocaleDateString('en-IN',{month:'short',year:'numeric'}),
   money(Object.entries(s.filled).filter(([,day])=>String(day).startsWith(m)).reduce((a,[c])=>a+c*s.mult,0),s.sym),
   money(spend.filter(x=>x.when.startsWith(m)).reduce((a,x)=>a+Number(x.amount),0)),
   t.filter(x=>x.completed&&String(x.completedAt).startsWith(m)).length].forEach(v=>tr.append(el('td',v)));body.append(tr)}}

$('search').oninput=e=>{const q=e.target.value.trim().toLowerCase(),out=$('results');out.replaceChildren();if(!q)return;
 const hits=[...(J(K.todo,{}).tasks||[]).map(x=>['tasks','Task',x.title]),...(J(K.notes,{}).notes||[]).map(x=>['notes','Note',`${x.title}: ${x.body}`]),
  ...spend.map(x=>['finance','Expense',`${x.when.slice(0,10)} ${money(x.amount)} ${x.category} ${x.notes||''}`])].filter(h=>h[2].toLowerCase().includes(q)).slice(0,20);
 hits.forEach(([v,type,text])=>{const b=el('button',`${type}: ${text.slice(0,100)}`,'row');b.onclick=()=>navigate(v);out.append(b)});
 if(!hits.length)out.append(el('p','Nothing found.'))};

/* Full backup: browser storage plus the Rupee Rush database. */
const mine=k=>Object.values(K).includes(k)||k.startsWith('rr-');
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('rupee-rush',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('queue',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const run=(d,name,mode,work)=>new Promise((ok,no)=>{const t=d.transaction(name,mode),q=work(t.objectStore(name));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error)});
$('export-backup').onclick=async()=>{try{const d=await db(),keys=await run(d,'kv','readonly',s=>s.getAllKeys()),kv=[];
 for(const k of keys)kv.push([k,await run(d,'kv','readonly',s=>s.get(k))]);
 const data={product:'Master Life Command Center',schemaVersion:2,storage:Object.fromEntries(Object.keys(localStorage).filter(mine).map(k=>[k,localStorage.getItem(k)])),kv,queue:await run(d,'queue','readonly',s=>s.getAll())};d.close();
 const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download=`master-life-backup-${today()}.json`;a.click();
 $('backup-msg').textContent='Backup saved. It contains your sync token, so keep it private.'}catch(e){$('backup-msg').textContent='Backup failed: '+e.message}};
$('import-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{
 const data=JSON.parse(await f.text());if(data.product!=='Master Life Command Center'||!data.storage)throw Error('this is not a Master Life backup');
 if(!confirm('Replace the data in this browser with this backup?'))return;
 document.querySelectorAll('iframe[src]').forEach(x=>x.remove());
 const d=await db();for(const[k,v]of data.kv||[])await run(d,'kv','readwrite',s=>s.put(v,k));
 for(const item of data.queue||[])await run(d,'queue','readwrite',s=>s.put(item));d.close();
 Object.entries(data.storage).forEach(([k,v])=>{if(mine(k))localStorage.setItem(k,String(v))});location.reload()}catch(err){$('backup-msg').textContent='Restore failed: '+err.message}};

$('webhook').value=localStorage.getItem(K.hook)||'';$('sheet').value=localStorage.getItem(K.sheet)||'';
const link=()=>{const u=$('sheet').value;$('open-sheet').hidden=!u.startsWith('https://');$('open-sheet').href=u};link();
$('save-webhook').onclick=()=>{localStorage.setItem(K.hook,$('webhook').value.trim());localStorage.setItem(K.sheet,$('sheet').value.trim());link();$('webhook-msg').textContent='Saved.'};
document.querySelectorAll('[data-view]').forEach(x=>x.onclick=()=>navigate(x.dataset.view));
$('today').textContent=new Date().toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});
navigate(names[location.hash.slice(1)]?location.hash.slice(1):'home');
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
