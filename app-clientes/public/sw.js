// Service worker: guarda o app para abrir mesmo sem internet e mostra os lembretes que chegam com o app fechado.
const CACHE = 'meuliso-v6-lembretes'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icon-192.png', '/favicon-32.png', '/marca/simbolo.png'])))
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))))
  self.clients.claim()
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  // Rede primeiro; se estiver offline, usa o que estiver guardado.
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copia = res.clone()
        caches.open(CACHE).then((c) => c.put(req, copia))
        return res
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('/'))),
  )
})

// Lembrete enviado pelo servidor (server/lembretes.mjs): { titulo, texto, rota, tag }
self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { texto: e.data ? e.data.text() : '' } }
  // Com o app aberto, a página toca o som do aviso (lib/sons.ts)
  self.clients.matchAll({ type: 'window' }).then((js) => js.forEach((j) => j.postMessage({ tipo: 'push', tag: d.tag || '' })))
  e.waitUntil(
    self.registration.showNotification(d.titulo || 'Meu Liso', {
      body: d.texto || 'Você tem um cuidado marcado para hoje.',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: d.tag || 'meuliso',
      data: { rota: typeof d.rota === 'string' && d.rota.startsWith('/') ? d.rota : '/inicio' },
    }),
  )
})

// Toque no aviso: abre o app na tela certa (usa uma janela já aberta, se houver)
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = new URL('/#' + ((e.notification.data && e.notification.data.rota) || '/inicio'), self.location.origin).href
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      const aberta = janelas.find((j) => new URL(j.url).origin === self.location.origin)
      if (aberta) return aberta.navigate(url).then((j) => (j || aberta).focus()).catch(() => aberta.focus())
      return self.clients.openWindow(url)
    }),
  )
})
