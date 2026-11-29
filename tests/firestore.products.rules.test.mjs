// 상품·관리자 권한 규칙. 실제 프로젝트에는 접속하지 않는다. 실행: npm.cmd run test:rules
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { deleteApp, initializeApp } from 'firebase/app'
import {
  Timestamp, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore,
  query, serverTimestamp, setDoc, updateDoc, where,
} from 'firebase/firestore/lite'

assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Firestore 에뮬레이터 안에서 실행해야 합니다.')
const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':')
// 규칙 테스트 파일은 같은 에뮬레이터를 쓰므로 하나씩 실행한다(--test-concurrency=1).
const projectId = 'demo-manmul'
const apps = []

function client(token) {
  const app = initializeApp({ projectId, apiKey: 'demo' }, `products-${apps.length}`)
  apps.push(app)
  const db = getFirestore(app)
  connectFirestoreEmulator(db, host, Number(port), token ? { mockUserToken: token } : {})
  return db
}
const user = (uid, verified) => client({ sub: uid, email: `${uid}@example.com`, email_verified: verified })

const admin = user('boss', true)
const unverifiedAdmin = user('boss', false)
const member = user('alice', true)
const guest = client()
const console_ = client('owner') // 규칙을 거치지 않는 콘솔 역할
const others = [['비로그인', guest], ['인증한 일반 회원', member], ['인증하지 않은 관리자 UID', unverifiedAdmin]]
after(() => Promise.all(apps.map(deleteApp)))

const denied = (promise) => assert.rejects(promise, { code: 'permission-denied' })
const product = (fields = {}) => ({
  name: '상품', price: 1000, categoryId: 'tools', description: '설명', imagePath: null, visibility: 'draft',
  createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...fields,
})
const publicQuery = (db) => query(collection(db, 'products'), where('visibility', '==', 'public'))

test('config/admin 문서가 없으면 아무도 관리자가 아니다', async () => {
  await denied(setDoc(doc(admin, 'products', 'early'), product()))
})

test('관리자 지정 문서는 앱에서 만들거나 바꿀 수 없다', async () => {
  for (const db of [guest, member, admin, unverifiedAdmin]) {
    await denied(setDoc(doc(db, 'config', 'admin'), { uid: 'alice' }))
  }
  await setDoc(doc(console_, 'config', 'admin'), { uid: 'boss' })
  for (const db of [member, admin]) {
    await denied(updateDoc(doc(db, 'config', 'admin'), { uid: 'alice' }))
    await denied(deleteDoc(doc(db, 'config', 'admin')))
  }
  assert.equal((await getDoc(doc(admin, 'config', 'admin'))).data().uid, 'boss')
  await denied(getDoc(doc(member, 'config', 'admin')))
  await denied(getDoc(doc(guest, 'config', 'admin')))
})

test('프로필에 관리자 표시를 넣어도 권한을 얻지 못한다', async () => {
  const profile = { email: 'alice@example.com', createdAt: serverTimestamp() }
  for (const extra of [{ role: 'admin' }, { admin: true }, { uid: 'boss' }]) {
    await denied(setDoc(doc(member, 'users', 'alice'), { ...profile, ...extra }))
  }
  await setDoc(doc(member, 'users', 'alice'), profile)
  await denied(setDoc(doc(member, 'products', 'mine'), product()))
  await deleteDoc(doc(member, 'users', 'alice'))
})

test('인증한 관리자는 상품을 만들고 읽고 고치고 전체를 조회한다', async () => {
  for (const [id, visibility] of [['pub', 'public'], ['draft', 'draft'], ['hidden', 'hidden']]) {
    await setDoc(doc(admin, 'products', id), product({ visibility }))
    assert.ok((await getDoc(doc(admin, 'products', id))).exists())
  }
  await updateDoc(doc(admin, 'products', 'pub'), { price: 2000, updatedAt: serverTimestamp() })
  assert.equal((await getDocs(collection(admin, 'products'))).size, 3)
  assert.equal((await getDoc(doc(admin, 'products', 'missing'))).exists(), false)
})

test('영구 삭제는 관리자도 할 수 없다', async () => {
  await denied(deleteDoc(doc(admin, 'products', 'draft')))
})

for (const [label, db] of others) {
  test(`${label}은 상품을 만들거나 바꾸거나 지울 수 없다`, async () => {
    await denied(setDoc(doc(db, 'products', 'new'), product({ visibility: 'public' })))
    await denied(updateDoc(doc(db, 'products', 'pub'), { price: 1, updatedAt: serverTimestamp() }))
    await denied(updateDoc(doc(db, 'products', 'draft'), { visibility: 'public', updatedAt: serverTimestamp() }))
    await denied(deleteDoc(doc(db, 'products', 'pub')))
  })

  test(`${label}은 초안·숨김 상품을 개별 조회와 목록 조회 모두에서 볼 수 없다`, async () => {
    assert.ok((await getDoc(doc(db, 'products', 'pub'))).exists())
    assert.deepEqual((await getDocs(publicQuery(db))).docs.map((item) => item.id), ['pub'])
    for (const id of ['draft', 'hidden', 'missing']) await denied(getDoc(doc(db, 'products', id)))
    await denied(getDocs(collection(db, 'products')))
    for (const visibility of ['draft', 'hidden']) {
      await denied(getDocs(query(collection(db, 'products'), where('visibility', '==', visibility))))
    }
    await denied(getDocs(query(collection(db, 'products'), where('price', '>=', 0))))
  })
}

test('형식에 맞지 않거나 필수 항목이 없는 상품은 관리자도 저장할 수 없다', async () => {
  const bad = [
    { name: '' }, { name: 'a'.repeat(101) }, { name: 1 },
    { price: -1 }, { price: 1.5 }, { price: '1000' }, { price: 100000001 },
    { categoryId: '' }, { categoryId: 'A B' },
    { description: '' }, { description: 'a'.repeat(5001) },
    { imagePath: 'https://example.com/a.png' }, { imagePath: 'javascript:alert(1)' }, { imagePath: '' },
    { visibility: 'published' }, { extra: true }, { summary: 1 }, { specs: 'x' }, { bestRank: '1' },
    { originalPrice: '1000' }, { originalPrice: -1 }, { originalPrice: 100000001 },
    { createdAt: Timestamp.fromMillis(0) }, { updatedAt: Timestamp.fromMillis(0) },
  ]
  for (const fields of bad) await denied(setDoc(doc(admin, 'products', 'bad'), product(fields)))
  for (const key of ['name', 'price', 'categoryId', 'description', 'imagePath', 'visibility']) {
    const fields = product()
    delete fields[key]
    await denied(setDoc(doc(admin, 'products', 'bad'), fields))
  }
  await denied(setDoc(doc(admin, 'products', 'Upper_Case'), product()))
  await denied(updateDoc(doc(admin, 'products', 'pub'), { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }))
  await setDoc(doc(admin, 'products', 'full'), product({
    imagePath: '/images/products/a-1.jpg', summary: '요약', specs: [{ label: '구성', value: '1' }], bestRank: 1, originalPrice: 30139211,
  }))
})

test('숨긴 상품은 바로 방문자에게서 사라진다', async () => {
  await updateDoc(doc(admin, 'products', 'pub'), { visibility: 'hidden', updatedAt: serverTimestamp() })
  await denied(getDoc(doc(guest, 'products', 'pub')))
  assert.equal((await getDocs(publicQuery(guest))).size, 0)
})


test('카탈로그 지정가는 해당 상품에만 허용한다', async () => {
  const price = 2357111317232931
  await setDoc(doc(admin, 'products', 'paper-catalog'), product({ price }))
  await denied(setDoc(doc(admin, 'products', 'other-catalog'), product({ price })))
  await denied(updateDoc(doc(admin, 'products', 'paper-catalog'), { price: price + 1, updatedAt: serverTimestamp() }))
})
