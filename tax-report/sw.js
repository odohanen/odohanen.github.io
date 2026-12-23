/* Service worker — step 20: cache name bumps every release so browsers
   install the new worker; navigations/index always network no-store so a
   new version appears immediately without uninstall/reinstall; cache is
   offline fallback only. Never cache version.json/desktop-shell.json. */
var CACHE='tax-report-v1.5.47';
self.addEventListener('install',function(e){self.skipWaiting();});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return k!==CACHE?caches.delete(k):null;}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  var url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;
  if(url.pathname.endsWith('version.json')||url.pathname.endsWith('desktop-shell.json'))return;
  var isDoc=e.request.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('index.html')||url.pathname.endsWith('manifest.json')||url.pathname.endsWith('sw.js');
  e.respondWith(fetch(e.request,{cache:isDoc?'no-store':'default'}).then(function(r){
    if(r.ok){var copy=r.clone();caches.open(CACHE).then(function(c){c.put(e.request,copy);});}
    return r;
  }).catch(function(){return caches.match(e.request,{ignoreSearch:true});}));
});
