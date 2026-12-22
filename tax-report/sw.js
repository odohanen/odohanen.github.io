/* Service worker — network-first so app updates always arrive fresh;
   cache only as offline fallback. Never cache version.json. */
var CACHE='tax-report-v1.5.39';
self.addEventListener('install',function(e){self.skipWaiting();});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return k!==CACHE?caches.delete(k):null;}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  var url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return; /* لا نعترض المنظومة ولا أي نطاق خارجي */
  if(url.pathname.endsWith('version.json')||url.pathname.endsWith('desktop-shell.json'))return;
  e.respondWith(fetch(e.request).then(function(r){
    var copy=r.clone();
    caches.open(CACHE).then(function(c){c.put(e.request,copy);});
    return r;
  }).catch(function(){return caches.match(e.request);}));
});
