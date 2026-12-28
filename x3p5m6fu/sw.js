/* La pàgina ja no necessita cap programa de fons. Aquest substitueix el d'abans als mòbils que el tenien: no fa res, només diu que sí a la
   porta vella (el navegador la pot tenir desada fins a 10 minuts), que així passa a j/index.html i d'allà a la nova, i la nova el treu. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { try { indexedDB.deleteDatabase('porter:' + new URL('./', self.location).pathname); } catch (_) {} await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.ports[0]) e.ports[0].postMessage('fet'); });
