// Firestore 에뮬레이터에서 firestore.rules를 검증한다. 실제 프로젝트에는 접속하지 않는다.
// 실행: firebase emulators:exec --only firestore --project demo-manmul "node --test tests/firestore.rules.test.mjs"
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { deleteApp, initializeApp } from 'firebase/app'
import {
  Timestamp, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs,
  getFirestore, increment, serverTimestamp, setDoc, updateDoc,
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
// 주문 규칙은 firestore.orders.rules.test.mjs에서 검사한다.
const paths = [['users', 'alice'], ['users', 'alice', 'cart', 'star']]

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

for (const [label, other] of [['다른 계정', bob], ['비로그인', guest]]) {
  test(`${label}은 남의 문서를 읽고 쓰고 지울 수 없다`, async () => {
    await setDoc(doc(alice, ...paths[0]), profile())
    await setDoc(doc(alice, ...paths[1]), item())

    for (const path of paths) {
      await denied(getDoc(doc(other, ...path)))
      await denied(updateDoc(doc(other, ...path), { updatedAt: serverTimestamp() }))
      await denied(deleteDoc(doc(other, ...path)))
    }
    await denied(getDocs(collection(other, 'users')))
    await denied(getDocs(collection(other, 'users', 'alice', 'cart')))
    // 남의 경로에 새 문서 만들기
    await denied(setDoc(doc(other, 'users', 'carol'), profile('bob@example.com')))
    await denied(setDoc(doc(other, 'users', 'alice', 'cart', 'new'), item()))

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

test('병합 처리 기록은 본인만 만들고 읽으며 고치거나 지울 수 없다', async () => {
  const id = '11111111-2222-3333-4444-555555555555'
  const ref = (db) => doc(db, 'users', 'alice', 'merges', id)
  await setDoc(ref(alice), { createdAt: serverTimestamp() })
  assert.ok((await getDoc(ref(alice))).exists())
  await denied(setDoc(ref(alice), { createdAt: serverTimestamp() }))
  await denied(deleteDoc(ref(alice)))
  for (const other of [bob, guest]) {
    await denied(getDoc(ref(other)))
    await denied(setDoc(doc(other, 'users', 'alice', 'merges', id.replace('1', '9')), { createdAt: serverTimestamp() }))
  }
  const bad = doc(alice, 'users', 'alice', 'merges', id.replace('1', '8'))
  await denied(setDoc(bad, { createdAt: Timestamp.fromMillis(0) }))
  await denied(setDoc(bad, { createdAt: serverTimestamp(), extra: 1 }))
  await denied(setDoc(doc(alice, 'users', 'alice', 'merges', 'short'), { createdAt: serverTimestamp() }))
})

test('장바구니 수량은 서버에서 더할 수 있고 99를 넘기면 거부한다', async () => {
  const ref = doc(alice, 'users', 'alice', 'cart', 'plus')
  const add = (n) => setDoc(ref, { quantity: increment(n), updatedAt: serverTimestamp() }, { merge: true })
  await add(2)
  await add(3)
  assert.equal((await getDoc(ref)).data().quantity, 5)
  await denied(add(95))
  await deleteDoc(ref)
})

test('정해 두지 않은 경로는 로그인해도 거부한다', async () => {
  for (const path of [['unlisted', 'x'], ['config', 'other'], ['users', 'alice', 'secrets', 's1']]) {
    await denied(getDoc(doc(alice, ...path)))
    await denied(setDoc(doc(alice, ...path), { a: 1 }))
  }
})

test('로그인 주소는 본인만 처음 한 번 지정하고 읽을 수 있다', async () => {
  const path = ['users', 'alice', 'preferences', 'loginAddress']
  const ref = doc(alice, ...path)
  await denied(setDoc(ref, { address: 'unknown' }))
  await denied(setDoc(ref, { address: 'mixed', other: true }))
  await denied(setDoc(doc(bob, ...path), { address: 'mixed' }))
  await setDoc(ref, { address: 'untranslated' })
  assert.equal((await getDoc(ref)).data().address, 'untranslated')
  await denied(updateDoc(ref, { address: 'earth' }))
  await denied(deleteDoc(ref))
  await denied(getDoc(doc(guest, ...path)))
  await denied(getDoc(doc(bob, ...path)))
})
