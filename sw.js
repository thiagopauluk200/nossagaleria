/* sw.js — versão antiga do site usava um service worker.
   Este arquivo só existe para se desinstalar nos aparelhos que abriram
   aquela versão. Pode ser apagado daqui a algumas semanas. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(self.registration.unregister().then(() => self.clients.matchAll()).then((cs) => cs.forEach((c) => c.navigate(c.url))));
});
