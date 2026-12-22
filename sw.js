// Keep only the public app and its bundled data. Never store GPS, imports or remote tiles.
const prefix = "atlas-" + self.registration.scope + "-";
const cacheName = prefix + "v3";
const assets = ["index.html","app.js","styles.css","atlas.css","data/spatial-data.js","data/minimalis.js",
  "vendor/leaflet.js","vendor/leaflet.css","vendor/images/marker-icon.png",
  "vendor/images/marker-icon-2x.png","vendor/images/marker-shadow.png","KOREKSI-DATA.html","SURVEI-KKN.html"];
const urls = new Set(assets.map(path => new URL(path,self.registration.scope).href));
self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)));
});
self.addEventListener("activate",event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>
    key.startsWith(prefix) && key!==cacheName).map(key=>caches.delete(key)))));
});
self.addEventListener("fetch",event=>{
  if (event.request.method!=="GET") return;
  const key = event.request.url===self.registration.scope ? self.registration.scope+"index.html" : event.request.url;
  if (!urls.has(key)) return;
  event.respondWith(fetch(event.request).catch(async()=>{
    const cache=await caches.open(cacheName);
    return await cache.match(key) || Response.error();
  }));
});
