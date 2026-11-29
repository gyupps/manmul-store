// 가상 주문 규칙. 실제 프로젝트에는 접속하지 않는다. 실행: npm.cmd run test:rules
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { deleteApp, initializeApp } from 'firebase/app'
import {
  Timestamp, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore,
  orderBy, query, serverTimestamp, setDoc, updateDoc, writeBatch,
} from 'firebase/firestore/lite'

assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Firestore 에뮬레이터 안에서 실행해야 합니다.')
const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':')
const apps = []

function client(uid, verified = true) {
  const app = initializeApp({ projectId: 'demo-manmul', apiKey: 'demo' }, `orders-${apps.length}`)
  apps.push(app)
  const db = getFirestore(app)
  const options = uid ? { mockUserToken: { sub: uid, email: `${uid}@example.com`, email_verified: verified } } : {}
  connectFirestoreEmulator(db, host, Number(port), options)
  return db
}

const buyer = client('buyer')
const unverified = client('buyer', false)
const other = client('intruder')
const guest = client()
after(() => Promise.all(apps.map(deleteApp)))

const denied = (promise) => assert.rejects(promise, { code: 'permission-denied' })
const line = (fields = {}) => ({ productId: 'star', name: '별', unitPrice: 1000, quantity: 2, ...fields })
const order = (items = [line()], fields = {}) => ({
  items,
  totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
  total: items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
  status: 'received',
  source: 'cart',
  createdAt: serverTimestamp(),
  ...fields,
})
let sequence = 0
const newRef = (db) => doc(db, 'users', 'buyer', 'orders', `MM-20261127-${String(++sequence).padStart(8, '0')}`)
const existing = (db) => doc(db, 'users', 'buyer', 'orders', 'MM-20261127-ABCDEF01')

test('인증한 본인은 주문을 만들고 개별·목록 조회한다', async () => {
  await setDoc(existing(buyer), order())
  assert.equal((await getDoc(existing(buyer))).data().total, 2000)
  const list = await getDocs(query(collection(buyer, 'users', 'buyer', 'orders'), orderBy('createdAt', 'desc')))
  assert.equal(list.size, 1)
  assert.equal((await getDoc(newRef(buyer))).exists(), false)
})

test('상품 7종, 최대 금액의 주문을 장바구니 변경과 한 번에 저장할 수 있다', async () => {
  const items = Array.from({ length: 7 }, (_, i) => line({ productId: `p-${i}`, unitPrice: 100000000, quantity: 99 }))
  const cartRef = (item) => doc(buyer, 'users', 'buyer', 'cart', item.productId)
  for (const item of items) await setDoc(cartRef(item), { quantity: 99, updatedAt: serverTimestamp() })
  // 수량을 남기는 갱신과 삭제가 섞여도 평가 한도 안이어야 한다.
  const batch = writeBatch(buyer)
  batch.set(newRef(buyer), order(items))
  items.forEach((item, index) => {
    if (index % 2) batch.delete(cartRef(item))
    else batch.set(cartRef(item), { quantity: 1, updatedAt: serverTimestamp() })
  })
  await batch.commit()
})

test('만든 주문은 본인도 고치거나 지우거나 덮어쓸 수 없다', async () => {
  await denied(updateDoc(existing(buyer), { total: 0 }))
  await denied(updateDoc(existing(buyer), { status: 'received' }))
  await denied(setDoc(existing(buyer), order()))
  await denied(deleteDoc(existing(buyer)))
})

test('카탈로그 99권 합계는 마지막 원까지 일치해야 한다', async () => {
  const catalog = line({ productId: 'paper-catalog', unitPrice: 2357111317232931, quantity: 99 })
  const total = String(BigInt(catalog.unitPrice) * 99n)
  await setDoc(newRef(buyer), order([catalog], { total }))
  await denied(setDoc(newRef(buyer), order([catalog], { total: Number(total) })))
  await denied(setDoc(newRef(buyer), order([catalog], { total: String(BigInt(total) - 1n) })))
  await setDoc(newRef(buyer), order([{ ...catalog, quantity: 1 }]))
})

test('미인증 회원은 자신의 일반 주문과 물리법칙 단일 커스텀 주문을 만들 수 있다', async () => {
  await setDoc(newRef(unverified), order())
  const law = line({ productId: 'undiscovered-law' })
  await setDoc(newRef(unverified), order([law], { source: 'buy' }))
  await setDoc(newRef(unverified), order([law], { source: 'custom' }))
  for (const items of [[line()], [law, line()]]) {
    await denied(setDoc(newRef(unverified), order(items, { source: 'custom' })))
  }
  for (const db of [guest, other]) await denied(setDoc(newRef(db), order([law], { source: 'custom' })))
})

for (const [label, db] of [['다른 회원', other], ['비로그인', guest]]) {
  test(`${label}은 회원 주문을 조회하거나 만들거나 바꿀 수 없다`, async () => {
    await denied(getDoc(existing(db)))
    await denied(getDocs(collection(db, 'users', 'buyer', 'orders')))
    await denied(setDoc(newRef(db), order()))
    await denied(updateDoc(existing(db), { total: 0 }))
    await denied(deleteDoc(existing(db)))
  })
}

test('필수 항목·자료형·범위·합계가 어긋난 주문은 거부한다', async () => {
  const good = line()
  const many = (count) => Array.from({ length: count }, (_, i) => line({ productId: `p-${i}` }))
  const bad = [
    order([]),
    order(many(8)),
    order([line({ quantity: 0 })]),
    order([line({ quantity: 100 })]),
    order([line({ quantity: 1.5 })]),
    order([line({ unitPrice: -1 })]),
    order([line({ unitPrice: 100000001 })]),
    order([line({ unitPrice: '1000' })], { total: 2000 }),
    order([line({ name: '' })]),
    order([line({ name: 'a'.repeat(101) })]),
    order([line({ productId: 'A B' })]),
    order([line({ extra: true })]),
    order([good, line({ productId: 'two', quantity: 0 })]),
    order([...many(6), line({ productId: 'last', quantity: 0 })]),
    order([good], { total: 1 }),
    order([good], { totalQuantity: 1 }),
    order([good], { status: 'paid' }),
    order([good], { source: 'gift' }),
    order([good], { paid: true }),
    order([good], { createdAt: Timestamp.fromMillis(0) }),
  ]
  for (const data of bad) await denied(setDoc(newRef(buyer), data))
  for (const key of ['items', 'totalQuantity', 'total', 'status', 'source', 'createdAt']) {
    const data = order()
    delete data[key]
    await denied(setDoc(newRef(buyer), data))
  }
  for (const key of ['productId', 'name', 'unitPrice', 'quantity']) {
    const item = line()
    delete item[key]
    await denied(setDoc(newRef(buyer), order([good], { items: [item] })))
  }
  await denied(setDoc(doc(buyer, 'users', 'buyer', 'orders', 'o1'), order()))
})
