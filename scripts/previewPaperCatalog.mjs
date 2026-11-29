// Start the project's Auth and Firestore emulators with --project demo-manmul first.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { deleteApp, initializeApp } from 'firebase/app'
import { connectFirestoreEmulator, doc, getFirestore, runTransaction, serverTimestamp } from 'firebase/firestore/lite'

const projectId = 'demo-manmul'
const root = fileURLToPath(new URL('../', import.meta.url))
const seed = JSON.parse(await readFile(new URL('../src/data/products.json', import.meta.url), 'utf8'))
const app = initializeApp({ projectId, apiKey: 'demo-key' })
const db = getFirestore(app)
connectFirestoreEmulator(db, '127.0.0.1', 8080, { mockUserToken: 'owner' })

try {
  let added = 0
  for (const { id, ...fields } of seed) {
    const ref = doc(db, 'products', id)
    const created = await runTransaction(db, async (transaction) => {
      if ((await transaction.get(ref)).exists()) return false
      transaction.set(ref, { ...fields, visibility: 'public', createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
      return true
    })
    if (created) added++
  }
  console.log(`로컬 상품 ${seed.length}개 확인, 신규 ${added}개 등록`)
} finally {
  await deleteApp(app)
}

if (!process.argv.includes('--seed-only')) {
  Object.assign(process.env, {
    VITE_FIREBASE_PROJECT_ID: projectId,
    VITE_FIREBASE_API_KEY: 'demo-key',
    VITE_FIREBASE_AUTH_DOMAIN: 'localhost',
    VITE_USE_EMULATORS: '1',
  })
  const { createServer } = await import('vite')
  const server = await createServer({ root, server: { host: '127.0.0.1', port: 5177, strictPort: true } })
  await server.listen()
  console.log('종이 카탈로그 상세 http://127.0.0.1:5177/#/product/paper-catalog')
}
