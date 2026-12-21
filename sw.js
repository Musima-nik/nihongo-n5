/* Японский N5 — офлайн-кэш. Версия сборки: 63b2ddb96a */
const CACHE='n5-app-v1', FONTS='n5-fonts-v1';
const SHELL=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==FONTS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
async function notify(){await new Promise(r=>setTimeout(r,1500));const cs=await self.clients.matchAll({type:'window'});cs.forEach(c=>c.postMessage('updated'));}
async function appShell(req){
  const c=await caches.open(CACHE);
  const isPage=req.mode==='navigate';
  const key=isPage?'index.html':req;
  const cached=await c.match(key,{ignoreSearch:true});
  const net=fetch(isPage?new Request('index.html',{cache:'no-cache'}):new Request(req,{cache:'no-cache'})).then(async r=>{
    if(r&&r.ok){
      if(isPage&&cached){const old=await c.match(key,{ignoreSearch:true}); const [a,b]=await Promise.all([old?old.text():'',r.clone().text()]); if(a!==b){await c.put(key,r.clone()); await notify(); return r;}}
      else await c.put(key,r.clone());
    }
    return r;}).catch(()=>null);
  if(cached) return {resp:cached,upd:net};
  const r=await net; return {resp:r||new Response('Нет сети',{status:503}),upd:null};
}
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET') return;
  const u=new URL(req.url);
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){
    e.respondWith(caches.open(FONTS).then(async c=>{const m=await c.match(req); if(m) return m; try{const r=await fetch(req); if(r&&(r.ok||r.type==='opaque')) c.put(req,r.clone()); return r;}catch(err){return new Response('',{status:504});}}));
    return;}
  if(u.origin===self.location.origin){const pr=appShell(req); e.respondWith(pr.then(o=>o.resp)); e.waitUntil(pr.then(o=>o.upd));}
});
