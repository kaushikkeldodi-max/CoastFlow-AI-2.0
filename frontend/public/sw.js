const CACHE_NAME = 'coastflow-network-v5'

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => {
        const host = self.location.hostname
        if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') {
          return self.registration.unregister().catch(() => {})
        }
        return undefined
      })
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin) return
  if (event.request.method !== 'GET') return

  // Always pass requests through to the network so updated modules, icons, and telemetry stay fresh.
  event.respondWith(
    fetch(event.request).catch(() =>
      caches.match(event.request).then((cached) => cached || caches.match('/index.html')),
    ),
  )
})
