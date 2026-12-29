'use strict';
const VERSION = '1.6.0';
const SCOPE = self.registration.scope;
const PREFIX = 'football-possession-poc:' + SCOPE + ':';
const CACHE = PREFIX + VERSION;
const url = path => new URL(path, SCOPE).href;
const INDEX = url('index.html');
const ASSETS = ['manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'].map(url);

self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    const cache = await caches.open(CACHE);
    // Refuse to activate a mixed release if hosting has not published every file yet.
    const response = await fetch(INDEX, {cache:'reload'});
    if(!response.ok || !(await response.clone().text()).includes('name="app-version" content="' + VERSION + '"')){
      throw new Error('App version mismatch');
    }
    await cache.put(INDEX,response);
    await cache.addAll(ASSETS.map(asset=>new Request(asset,{cache:'reload'})));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    await Promise.all((await caches.keys()).filter(name=>name.startsWith(PREFIX)&&name!==CACHE).map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if(event.data?.type==='ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', event => {
  if(event.request.method!=='GET') return;
  const target=new URL(event.request.url);
  if(target.origin!==self.location.origin) return;
  if(event.request.mode==='navigate' && (target.pathname===new URL(SCOPE).pathname || target.pathname===new URL(INDEX).pathname)){
    event.respondWith((async()=> (await (await caches.open(CACHE)).match(INDEX)) || fetch(event.request))());
  } else if(ASSETS.includes(target.href)){
    event.respondWith((async()=> (await (await caches.open(CACHE)).match(target.href)) || fetch(event.request))());
  }
});






