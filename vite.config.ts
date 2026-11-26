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
  server: {
    fs: {
      // Preserve Vite's default deny patterns alongside the private writing notes.
      deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/WORLD_BIBLE.md'],
    },
  },
  plugins: [
    react(),
    {
      name: 'brand-metadata',
      transformIndexHtml(html) {
        return html
          .replace('__BRAND_TITLE__', () => escapeHtml(`${brand.nameKo} | ${brand.nameEn}`))
          .replace('__BRAND_DESCRIPTION__', () => escapeHtml(`${brand.nameKo} (${brand.nameEn}) — 음식, 도구, 코스모스 상품을 만나보세요.`))
      },
    },
  ],
})
