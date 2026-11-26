// Firestore 에뮬레이터에서 firestore.rules를 검증한다. 실제 프로젝트에는 접속하지 않는다.
// 실행: firebase emulators:exec --only firestore --project demo-manmul "node --test tests/firestore.rules.test.mjs"
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { deleteApp, initializeApp } from 'firebase/app'
import {
  Timestamp, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs,
  getFirestore, serverTimestamp, setDoc, updateDoc,
} from 'firebase/firestore/lite'

assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Firestore 에뮬레이터 안에서 실행해야 합니다.')
const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':')
const apps = []

function client(uid) {
  const app = initializeApp({ projectId: 'demo-manmul', apiKey: 'demo' }, `app-${apps.length}`)
  apps.push(app)
  const db = getFirestore(app)
  const options = uid ? { mockUserToken: { sub: uid, email: `${uid}@example.com` } } : {}
  connectFirestoreEmulator(db, host, Number(port), options)
  return db
}

const alice = client('alice')
const bob = client('bob')
const guest = client()
after(() => Promise.all(apps.map(deleteApp)))

const denied = (promise) => assert.rejects(promise, { code: 'permission-denied' })
const profile = (email = 'alice@example.com') => ({ email, createdAt: serverTimestamp() })
const item = (quantity = 2) => ({ quantity, updatedAt: serverTimestamp() })
const paths = [['users', 'alice'], ['users', 'alice', 'cart', 'star'], ['users', 'alice', 'orders', 'o1']]

test('본인은 프로필을 만들고 읽고 고치고 지운다', async () => {
  const ref = doc(alice, 'users', 'alice')
  await setDoc(ref, profile())
  const { createdAt } = (await getDoc(ref)).data()
  await setDoc(ref, { email: 'alice@example.com', createdAt })
  await deleteDoc(ref)
})

test('본인은 장바구니를 만들고 읽고 고치고 지운다', async () => {
  const ref = doc(alice, 'users', 'alice', 'cart', 'star')
  await setDoc(ref, item())
  assert.equal((await getDoc(ref)).data().quantity, 2)
  await setDoc(ref, item(99))
  assert.equal((await getDocs(collection(alice, 'users', 'alice', 'cart'))).size, 1)
  await deleteDoc(ref)
})

test('본인은 주문 내역을 만들고 읽고 고치고 지운다', async () => {
  const ref = doc(alice, 'users', 'alice', 'orders', 'o1')
  await setDoc(ref, { memo: 'a' })
  await updateDoc(ref, { memo: 'b' })
  assert.equal((await getDocs(collection(alice, 'users', 'alice', 'orders'))).size, 1)
  await deleteDoc(ref)
})

for (const [label, other] of [['다른 계정', bob], ['비로그인', guest]]) {
  test(`${label}은 남의 문서를 읽고 쓰고 지울 수 없다`, async () => {
    await setDoc(doc(alice, ...paths[0]), profile())
    await setDoc(doc(alice, ...paths[1]), item())
    await setDoc(doc(alice, ...paths[2]), { memo: 'a' })

    for (const path of paths) {
      await denied(getDoc(doc(other, ...path)))
      await denied(updateDoc(doc(other, ...path), { updatedAt: serverTimestamp() }))
      await denied(deleteDoc(doc(other, ...path)))
    }
    await denied(getDocs(collection(other, 'users')))
    await denied(getDocs(collection(other, 'users', 'alice', 'cart')))
    await denied(getDocs(collection(other, 'users', 'alice', 'orders')))
    // 남의 경로에 새 문서 만들기
    await denied(setDoc(doc(other, 'users', 'carol'), profile('bob@example.com')))
    await denied(setDoc(doc(other, 'users', 'alice', 'cart', 'new'), item()))
    await denied(setDoc(doc(other, 'users', 'alice', 'orders', 'new'), { memo: 'x' }))

    for (const path of paths.toReversed()) await deleteDoc(doc(alice, ...path))
  })
}

test('본인이라도 형식에 맞지 않는 프로필은 거부한다', async () => {
  const ref = doc(alice, 'users', 'alice')
  await denied(setDoc(ref, profile('bob@example.com')))
  await denied(setDoc(ref, { ...profile(), role: 'admin' }))
  await denied(setDoc(ref, { email: 'alice@example.com' }))
  await denied(setDoc(ref, { email: 'alice@example.com', createdAt: Timestamp.fromMillis(0) }))
  await setDoc(ref, profile())
  await denied(updateDoc(ref, { createdAt: Timestamp.fromMillis(0) }))
  await deleteDoc(ref)
})

test('본인이라도 형식에 맞지 않는 장바구니 항목은 거부한다', async () => {
  const ref = doc(alice, 'users', 'alice', 'cart', 'star')
  for (const bad of [item(0), item(100), item(1.5), item('2'), { ...item(), price: 0 }, { quantity: 1 }]) {
    await denied(setDoc(ref, bad))
  }
  await denied(setDoc(doc(alice, 'users', 'alice', 'cart', 'x'.repeat(101)), item()))
})

test('정해 두지 않은 경로는 로그인해도 거부한다', async () => {
  for (const path of [['unlisted', 'x'], ['config', 'other'], ['users', 'alice', 'secrets', 's1']]) {
    await denied(getDoc(doc(alice, ...path)))
    await denied(setDoc(doc(alice, ...path), { a: 1 }))
  }
})
