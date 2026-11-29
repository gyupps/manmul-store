import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import App from './App.tsx'
import { watchStorefrontRelease } from './storefrontUpdate'

const entry = new URL(window.location.href)
if (entry.searchParams.has('__storefront')) {
  entry.searchParams.delete('__storefront')
  window.history.replaceState(window.history.state, '', entry)
}

if (import.meta.env.PROD) watchStorefrontRelease()

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // The hash router also works when the browser disallows service workers.
  void navigator.serviceWorker.register('/storefront-navigation.js').catch(() => {})
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
