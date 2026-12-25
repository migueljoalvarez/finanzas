const C='finanzas-v5';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','css/app.css?v=5','lib/xlsx.full.min.js','lib/exceljs.min.js',
 ...['boursorama.png','yomoni.png','traderepublic.svg','revolut.svg','americanexpress.svg','bancolombia.svg','societegenerale.svg'].map(f=>'logos/'+f),
 ...['i18n','util','schema','store','calc','cats','excel','drive','ui','edit','logos','cobros','pago','view-add','view-list','view-acc','view-dash','view-more','app'].map(f=>`js/${f}.js?v=5`)];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  // Drive y el inicio de sesión de Google siempre van a la red
  if(e.request.method!=='GET'||u.hostname==='www.googleapis.com'||u.hostname.endsWith('accounts.google.com')||u.hostname==='oauth2.googleapis.com')return;
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(e.request);
    const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>hit);
    return hit||net;
  }));
});
