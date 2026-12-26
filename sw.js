const version='1.1.1'
const prefix='zhiyu-practice-'
const name=prefix+'v'+version
const base=new URL('./',self.location)
const fresh=async file=>{
 const url=new URL(file,base)
 url.searchParams.set('release',version)
 const response=await fetch(url,{cache:'no-store'})
 if(!response.ok||response.redirected)throw Error('Download failed '+file)
 return response
}
async function digest(file,response){
 const data=file.endsWith('.png')?await response.arrayBuffer():
  new TextEncoder().encode((await response.text()).replaceAll('\r\n','\n'))
 const bytes=await crypto.subtle.digest('SHA-256',data)
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
}
async function install(){
 const release=await (await fresh('release.json')).json()
 if(release.version!==version||!release.hashes?.['index.html'])throw Error('Release mismatch')
 // The old cache remains in service until every asset in this build is available.
 const pairs=await Promise.all(Object.entries(release.hashes).map(async ([file,expected])=>{
  const response=await fresh(file)
  if(await digest(file,response.clone())!==expected)throw Error('Unexpected contents '+file)
  return [file,response]
 }))
 const cache=await caches.open(name)
 await Promise.all(pairs.map(([file,response])=>cache.put(new URL(file,base).href,response)))
 await self.skipWaiting()
}
self.addEventListener('install',event=>event.waitUntil(install()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 for(const key of await caches.keys()){
  if(key.startsWith(prefix)&&key!==name)await caches.delete(key)
 }
})()))
self.addEventListener('message',event=>{
 if(event.data==='version')event.ports[0]?.postMessage(version)
})
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(event.request.method!=='GET'||url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return
 const file=url.pathname.slice(base.pathname.length)||'index.html'
 // Repair and release checks must remain reachable even if an older shell is cached.
 if(['release.json','repair.html','sw.js'].includes(file)||url.searchParams.has('repair'))return
 event.respondWith((async()=>{
  const cached=await caches.match(new URL(file,base).href,{cacheName:name})
  return cached||fetch(event.request)
 })())
})
