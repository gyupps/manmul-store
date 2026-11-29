// A restored tab may still be running the release loaded before it was hidden.
// Apply an update on the next page change so an open form is never interrupted.
export function watchStorefrontRelease() {
  const entry = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src
  if (!entry) return

  let checking = false
  let updateReady = false
  const check = async () => {
    if (document.hidden || checking || updateReady) return
    checking = true
    try {
      const response = await fetch('/index.html', { cache: 'no-store' })
      if (!response.ok) return
      const html = await response.text()
      const next = new DOMParser().parseFromString(html, 'text/html')
        .querySelector('script[type="module"][src]')?.getAttribute('src')
      if (next) updateReady = new URL(next, response.url).href !== entry
    } catch {
      // Keep the current page usable offline.
    } finally {
      checking = false
    }
  }

  document.addEventListener('visibilitychange', check)
  window.addEventListener('pageshow', event => { if (event.persisted) void check() })
  window.addEventListener('hashchange', () => {
    if (updateReady) window.location.reload()
  })
}
