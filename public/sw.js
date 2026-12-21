const v='biblioteca-shell-1'
self.addEventListener('install',e=>e.waitUntil(caches.open(v).then(c=>c.addAll(['/offline.html','/icon-192.png','/salone.webp'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('biblioteca-shell-')&&k!==v).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==self.location.origin||e.request.method!=='GET'||u.pathname.startsWith('/api/'))return
 if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.match('/offline.html')))
 else if(['/icon-192.png','/salone.webp'].includes(u.pathname))e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request)))
})
