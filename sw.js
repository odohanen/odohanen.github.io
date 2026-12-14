
/* GitHub Pages binary transport: .mp3/.png/.jpg/.webp/.woff2 stored as .b64 text */
const __mime={mp3:'audio/mpeg',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',woff2:'font/woff2'};
self.addEventListener('fetch',function(e){
  const u=new URL(e.request.url);
  if(u.origin!==self.location.origin) return;
  if(/\/(bukhari|muslim)-data\.js$/.test(u.pathname)){
    e.respondWith((async()=>{
      const cache=await caches.open('zad-bin-v1');
      const hit=await cache.match(e.request); if(hit) return hit;
      let txt='';
      for(let i=1;i<=20;i++){
        const r=await fetch(u.pathname+'.part'+i);
        if(!r.ok) break;
        txt+=await r.text();
      }
      if(!txt) return new Response('',{status:404});
      const resp=new Response(txt,{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'public, max-age=86400'}});
      cache.put(e.request,resp.clone()); return resp;
    })());
    return;
  }
  const m=u.pathname.match(/\.(mp3|png|jpg|jpeg|webp|woff2)$/i);
  if(!m) return;
  e.respondWith((async()=>{
    const cache=await caches.open('zad-bin-v1');
    const hit=await cache.match(e.request); if(hit) return hit;
    let r=await fetch(u.pathname+'.b64');
    let txt='';
    if(r.ok){ txt=(await r.text()).trim(); }
    else{
      for(let i=1;i<=20;i++){
        const pr=await fetch(u.pathname+'.b64.part'+i);
        if(!pr.ok) break;
        txt+=(await pr.text()).trim();
      }
      if(!txt) return r;
    }
    const bin=atob(txt); const bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
    const resp=new Response(bytes,{headers:{'Content-Type':__mime[m[1].toLowerCase()],'Cache-Control':'public, max-age=86400'}});
    cache.put(e.request,resp.clone()); return resp;
  })());
});

/* زاد المؤمن — Service Worker
   1) Offline cache for the app assets.
   2) Stores the prayer/azkar schedule (sent by the page) in IndexedDB.
   3) On Periodic Background Sync / Background Sync wake-ups, fires any due
      notifications even while the app is fully closed.
   The page additionally schedules the same events as system notifications
   with TimestampTrigger (where the browser supports it), which is the layer
   that fires at the exact prayer time after the app has been closed. */
"use strict";

var CACHE = "zad-sw-v25";
var CORE = [
  /* The app page itself — resolved against the worker script URL, this
     is the index.html one level up. Without it, a page-level-scope
     worker had nothing to serve for offline navigations. */
  "index.html",
  "assets/adhan.mp3",
  "assets/adhan-qatami.mp3",
  "assets/adhan-fajr.mp3",
  "assets/dua-shaarawy.mp3",
  "assets/near-prayer-fajr.mp3",
  "assets/near-prayer-dhuhr.mp3",
  "assets/near-prayer-asr.mp3",
  "assets/near-prayer-maghrib.mp3",
  "assets/near-prayer-isha.mp3",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/icon-180.png",
  "assets/icon-maskable-512.png",
  "assets/manifest.webmanifest",
  "assets/quran-data.js",
  "assets/azkar-data.js",
  "assets/sahih-series-data.js",
  "assets/nawawi-data.js",
  "assets/sharh-data.js",
  "assets/bukhari-data.js.part1",
  "assets/bukhari-data.js.part2",
  "assets/bukhari-data.js.part3",
  "assets/bukhari-data.js.part4",
  "assets/bukhari-data.js.part5",
  "assets/muslim-data.js.part1",
  "assets/muslim-data.js.part2",
  "assets/muslim-data.js.part3",
  "assets/muslim-data.js.part4",
  "assets/muslim-data.js.part5"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) {
        /* Cache each core file on its own: one failed URL must not
           discard the whole precache the way an atomic addAll did. */
        return Promise.all(CORE.map(function (u) { return c.add(u).catch(function () {}); }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return (k === CACHE || k === "zad-bin-v1") ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then(function (res) {
      /* Cache only successful responses — an error page or a failed
         cross-origin response must never overwrite a good copy. */
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(e.request).then(function (hit) {
        if (hit) return hit;
        /* Offline navigation with nothing cached for this exact URL:
           serve the app page itself so the installed app still opens. */
        if (e.request.mode === "navigate") return caches.match("index.html");
        return Response.error();
      });
    })
  );
});

/* ---------------- Schedule store (IndexedDB) ---------------- */
function db() {
  return new Promise(function (res, rej) {
    var rq = indexedDB.open("zad-bg", 1);
    rq.onupgradeneeded = function () { rq.result.createObjectStore("sched", { keyPath: "tag" }); };
    rq.onsuccess = function () { res(rq.result); };
    rq.onerror = function () { rej(rq.error); };
  });
}
function storeItems(items) {
  return db().then(function (d) {
    return new Promise(function (res) {
      var tx = d.transaction("sched", "readwrite"), st = tx.objectStore("sched");
      st.clear();
      (items || []).forEach(function (it) { st.put(it); });
      tx.oncomplete = function () { res(); };
      tx.onerror = function () { res(); };
    });
  }).catch(function () {});
}
function clearItems() {
  return db().then(function (d) {
    return new Promise(function (res) {
      var tx = d.transaction("sched", "readwrite");
      tx.objectStore("sched").clear();
      tx.oncomplete = function () { res(); };
      tx.onerror = function () { res(); };
    });
  }).catch(function () {});
}
function takeDue() {
  return db().then(function (d) {
    return new Promise(function (res) {
      var out = [], now = Date.now();
      var tx = d.transaction("sched", "readwrite"), st = tx.objectStore("sched");
      var rq = st.getAll();
      rq.onsuccess = function () {
        (rq.result || []).forEach(function (it) {
          if (it.time <= now && now - it.time < 2 * 60 * 60 * 1000) { out.push(it); st.delete(it.tag); }
          else if (it.time <= now || it.time - now > 8 * 86400000) st.delete(it.tag);
        });
      };
      tx.oncomplete = function () { res(out); };
      tx.onerror = function () { res(out); };
    });
  }).catch(function () { return []; });
}
function fireDue() {
  return takeDue().then(function (due) {
    return Promise.all(due.map(function (it) {
      return self.registration.showNotification(it.title, {
        body: it.body,
        tag: it.tag,
        icon: "assets/icon-192.png",
        badge: "assets/icon-192.png",
        data: { url: "index.html", adhan: it.adhan || null }
      }).catch(function () {});
    }));
  });
}

self.addEventListener("periodicsync", function (e) {
  if (e.tag === "zad-bg-tick") e.waitUntil(fireDue());
});
self.addEventListener("sync", function (e) {
  if (e.tag === "zad-bg-tick") e.waitUntil(fireDue());
});
self.addEventListener("message", function (e) {
  var d = e.data || {};
  if (d.type === "zad-schedule") e.waitUntil(storeItems(d.items || []));
  if (d.type === "zad-clear") e.waitUntil(clearItems());
});
self.addEventListener("push", function (e) {
  var body = "لا تنسَ ذكر الله";
  try { if (e.data) body = e.data.text() || body; } catch (err) {}
  e.waitUntil(self.registration.showNotification("زاد المؤمن", {
    body: body, icon: "assets/icon-192.png", badge: "assets/icon-192.png", data: { url: "index.html" }
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var data = e.notification.data || {};
  var url = data.url || "index.html";
  var target = new URL(url, self.registration.scope).href;
  var adhanKey = data.adhan || null;
  if (adhanKey) target += "#adhan=" + adhanKey;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].url.indexOf("index.html") !== -1) {
          var c = list[i];
          if (adhanKey && c.postMessage) c.postMessage({ type: "zad-play-adhan", key: adhanKey });
          return c.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
