// Take control of storefront navigations, including history entries from older releases.
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname)) {
    event.respondWith(fetch(request, { cache: 'no-store' }))
  } else if (request.destination === 'script' && /^\/assets\/index-[\w-]+\.js$/.test(url.pathname)) {
    // Revalidate the entry even if the restored document predates this worker.
    event.respondWith(fetch(request, { cache: 'no-cache' }))
  }
})
