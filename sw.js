const CACHE='master-life-v2';
const CORE=['./','index.html','hub.js','manifest.webmanifest','assets/icon.svg','apps/savings.html','apps/notes.html','apps/tasks.html','apps/rupee-rush/index.html','apps/rupee-rush/app.css','apps/rupee-rush/core.js','apps/rupee-rush/store.js','apps/rupee-rush/xlsx-lite.js','apps/rupee-rush/app.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('master-life-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// Network first, so updates arrive; saved copy when offline.
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy))}return res}).catch(()=>caches.open(CACHE).then(c=>c.match(r,{ignoreSearch:true}))))});
