/* Serveix el que hi ha sota «j/»: baixa cada fitxer xifrat, el desxifra amb la clau de l'enllaç i el dona al navegador. */
'use strict';
const ARREL = new URL('./', self.location).pathname, DINS = ARREL + 'j/', BD = 'porter:' + ARREL, MAG = 'porter:' + ARREL;
let estat = null, darrer = null;
const bd = (mode, f) => new Promise((ok, no) => { const o = indexedDB.open(BD, 1); o.onupgradeneeded = () => o.result.createObjectStore('e'); o.onerror = () => no(o.error);
  o.onsuccess = () => { const t = o.result.transaction('e', mode), q = f(t.objectStore('e')); t.oncomplete = () => { ok(q.result); o.result.close(); }; t.onerror = () => { no(t.error); o.result.close(); }; }; });
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { const p = e.ports[0]; e.waitUntil((async () => {
  try { estat = { clau: e.data.clau, man: e.data.man }; darrer = null; await bd('readwrite', s => s.put(estat, 'e'));
    try { const m = await caches.open(MAG), vius = new Set(Object.values(estat.man).map(x => x.n)); for (const r of await m.keys()) if (!vius.has(r.url.split('/').pop())) await m.delete(r); } catch (_) {}
    p.postMessage('fet'); } catch (x) { p.postMessage(String(x)); } })()); });
let pend = 0, tdiu = 0; const diu = n => { pend += n; if (tdiu) return; tdiu = setTimeout(async () => { const b = pend; pend = tdiu = 0; for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage({ baixat: b }); }, 90); };
async function dades(x) {
  if (darrer && darrer.n === x.n) return darrer.d;
  const u = ARREL + 'p/' + x.n; let m = null, r = null; try { m = await caches.open(MAG); r = await m.match(u); } catch (_) {}
  if (!r) { r = await fetch(u); if (!r.ok) throw new Error('fitxer ' + r.status); if (x.m > 3e5 && r.body) r = new Response(r.body.pipeThrough(new TransformStream({ transform(k, c) { c.enqueue(k); diu(k.byteLength); } })), { headers: r.headers }); if (m) try { await m.put(u, r.clone()); } catch (_) {} }
  const b = new Uint8Array(await r.arrayBuffer());
  let d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: new TextEncoder().encode(x.n) }, estat.clau, b.subarray(12));
  if (x.z) d = await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if (x.t.startsWith('video/')) darrer = { n: x.n, d }; return d; }
async function serveix(req) {
  if (!estat) try { estat = await bd('readonly', s => s.get('e')); } catch (_) {}
  if (!estat) return req.mode === 'navigate' ? Response.redirect(ARREL) : new Response('', { status: 404 });
  const rel = decodeURIComponent(new URL(req.url).pathname.slice(DINS.length)) || 'index.html', x = estat.man[rel] || estat.man[rel.replace(/\/?$/, '/index.html')];
  if (!x) return new Response('', { status: 404 });
  const d = await dades(x), cap = { 'Content-Type': x.t, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' }, g = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!g || (!g[1] && !g[2])) return new Response(d, { headers: { ...cap, 'Content-Length': d.byteLength } });
  const n = d.byteLength, a = g[1] ? +g[1] : Math.max(0, n - +g[2]), z = g[1] && g[2] ? Math.min(+g[2], n - 1) : n - 1;
  if (a >= n) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + n } });
  return new Response(d.slice(a, z + 1), { status: 206, headers: { ...cap, 'Content-Range': `bytes ${a}-${z}/${n}`, 'Content-Length': z + 1 - a } }); }
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (u.origin === location.origin && u.pathname.startsWith(DINS)) e.respondWith(serveix(e.request)); });
