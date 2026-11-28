// Hosting serves this only when an old document requests a retired Vite entry.
const page = new URL(window.location.href)
if (!page.searchParams.has('__storefront')) {
  page.searchParams.set('__storefront', Date.now().toString(36))
  window.location.replace(page.href)
}
