const prefix='zhiyu-practice-'
const version=prefix+'v1.1.0'
const base=new URL('./',self.location).pathname
const assets=['./','./index.html','./style.css','./app.js','./model.mjs','./bank.mjs','./b1.mjs','./manifest.webmanifest','./landscape.svg','./icon.svg','./icon-192.png','./icon-512.png','./apple.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(base))return
 e.respondWith(caches.open(version).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))
})
