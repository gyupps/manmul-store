import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { brand } from './src/brand.ts'

const escapeHtml = (value: string) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;')

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'brand-metadata',
      transformIndexHtml(html) {
        return html
          .replace('__BRAND_TITLE__', () => escapeHtml(`${brand.nameKo} | ${brand.nameEn}`))
          .replace('__BRAND_DESCRIPTION__', () => escapeHtml(`${brand.nameKo} (${brand.nameEn}) — 인터랙티브 호러 웹사이트`))
      },
    },
  ],
})
