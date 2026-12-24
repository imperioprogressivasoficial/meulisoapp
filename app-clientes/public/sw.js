// Service worker: guarda o app para abrir mesmo sem internet e mostra os lembretes que chegam com o app fechado.
const CACHE = 'meuliso-v8-fotos'
// Fotos e arquivos com nome versionado não mudam: vêm direto do aparelho depois da primeira vez.
const FOTOS = 'meuliso-fotos-v1'
const guardadoPrimeiro = (url) => url.pathname.startsWith('/img/') || url.pathname.startsWith('/marca/') || url.pathname.startsWith('/assets/')

// Servidor reiniciando ou internet oscilando: tenta mais duas vezes antes de desistir da foto.
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const buscarComPaciencia = (req, n = 0) =>
  fetch(req).then((res) => (res.status >= 500 && n < 2 ? espera(1500 * (n + 1)).then(() => buscarComPaciencia(req, n + 1)) : res))
    .catch((erro) => (n < 2 ? espera(1500 * (n + 1)).then(() => buscarComPaciencia(req, n + 1)) : Promise.reject(erro)))

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icon-192.png', '/favicon-32.png', '/marca/simbolo.png'])))
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== FOTOS).map((k) => caches.delete(k)))))
  self.clients.claim()
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  const url = new URL(req.url)
  if (guardadoPrimeiro(url)) {
    // Do aparelho primeiro; se ainda não tiver, baixa e guarda.
    e.respondWith(
      caches.open(FOTOS).then((c) => c.match(req).then((guardada) => guardada || buscarComPaciencia(req).then((res) => {
        if (res.ok && res.status === 200) c.put(req, res.clone())
        return res
      }))),
    )
    return
  }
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
