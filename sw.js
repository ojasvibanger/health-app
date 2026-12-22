/* Beyond offline support: keeps a copy of the app on the phone so it opens without internet.
   Bump VERSION if the app ever seems stuck on an old copy. */
const VERSION='fitlog-v25';
const FILES=['./','./index.html','./app.js','./health.js','./app2.js','./plan.js','./supps.js','./rate.js','./superset.js','./mealai.js','./mind.js','./dash.js','./nav.js','./cloud.js','./firebase-config.js','./manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
/* Show the saved copy straight away, and fetch a fresh copy in the background for next time. */
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);const same=u.origin===location.origin,font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)||(u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/'));
  if(!same&&!font)return;
  e.respondWith(caches.open(VERSION).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:same});
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    return (await net)||(r.mode==='navigate'?c.match('./index.html'):Response.error());
  }));
});
