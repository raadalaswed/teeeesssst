/* عطاريات الولاء — Service Worker
   استراتيجية: صفحات HTML تُجلب من الشبكة أولاً (لتصل التحديثات فوراً)،
   والملفات الثابتة والخطوط تُخزّن للسرعة والعمل دون اتصال. */
const CACHE="walaa-v1";
const CORE=["./","./index.html","./products.html","./order.html","./track.html","./manifest.json"];

self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET")return;
  const url=new URL(req.url);
  // لا نعترض طلبات Firebase / Supabase / التيليغرام — تمر مباشرة للشبكة
  if(/firestore|firebaseio|googleapis|gstatic|supabase|workers\.dev/.test(url.host)){return;}
  // HTML: الشبكة أولاً
  if(req.mode==="navigate"||req.destination==="document"){
    e.respondWith(fetch(req).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp));return r;}).catch(()=>caches.match(req).then(m=>m||caches.match("./index.html"))));
    return;
  }
  // باقي الأصول: الكاش أولاً ثم الشبكة
  e.respondWith(caches.match(req).then(m=>m||fetch(req).then(r=>{if(r.ok&&(url.origin===location.origin||/fonts\.g/.test(url.host))){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp));}return r;}).catch(()=>m)));
});
