const CACHE = 'fundario-__VERSION__'
const FILES = __FILES__

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('fundario-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET') return
  // Imágenes de las cartas de TCGdex: no cambian nunca, así que se guardan la primera vez.
  if (url.origin === 'https://assets.tcgdex.net') {
    e.respondWith(caches.open('cartas-fundario').then((c) => c.match(e.request).then((r) => r || fetch(e.request).then((res) => {
      if (res.ok) c.put(e.request, res.clone())
      return res
    }))))
    return
  }
  // Los datos de Supabase y de la API de TCGdex nunca pasan por aquí: solo los archivos de la app.
  if (url.origin !== location.origin) return
  // Ilustraciones: se guardan la primera vez que se ven, para tenerlas sin conexión.
  if (url.pathname.startsWith('/img/')) {
    e.respondWith(caches.open('imagenes-fundario').then((c) => c.match(e.request).then((r) => r || fetch(e.request).then((res) => {
      if (res.ok) c.put(e.request, res.clone())
      return res
    }))))
  } else if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('/', { ignoreVary: true })))
  } else {
    e.respondWith(caches.match(e.request, { ignoreVary: true }).then((r) => r || fetch(e.request)))
  }
})
