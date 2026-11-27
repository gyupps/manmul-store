// 진행 중인 주문 번호 보관소.
// localStorage는 Web Lock 안에서도 다른 탭의 쓰기가 늦게 보일 수 있어,
// '없으면 만들기'와 '한 번만 꺼내기'가 원자적인 IndexedDB 트랜잭션을 쓴다.
const DATABASE = 'manmul-store'
const STORE = 'checkout'

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

// 트랜잭션이 확정된 뒤에만 결과를 돌려준다. 저장하지 못하면 예외
async function transact<T>(work: (store: IDBObjectStore, done: (value: T) => void) => void) {
  const database = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, 'readwrite')
      let result: T
      transaction.oncomplete = () => resolve(result)
      transaction.onabort = () => reject(transaction.error)
      work(transaction.objectStore(STORE), (value) => { result = value })
    })
  } finally {
    database.close()
  }
}

// 값은 주문 번호 문자열이다. 주문 내용이 입력에 따라 달라지는 경우(커스텀 주문)는
// 번호와 함께 그 번호로 처음 보낸 내용의 서명을 묶어 둔다.
type Reservation = string | { id: string; signature: string }

const idOf = (value: Reservation | undefined) => (typeof value === 'object' ? value.id : value)

export const reservedId = (name: string) =>
  transact<string | undefined>((store, done) => {
    const found = store.get(name)
    found.onsuccess = () => done(idOf(found.result))
  })

/**
 * 예약이 있으면 그 번호를, 없으면 candidate를 저장해 돌려준다.
 * conflict: 같은 번호를 다른 서명의 내용으로 이미 예약했음. 확인과 저장은 한 트랜잭션이다.
 */
export const reserve = (name: string, candidate: string, signature?: string) =>
  transact<{ id: string; conflict: boolean }>((store, done) => {
    const found = store.get(name)
    found.onsuccess = () => {
      const current: Reservation | undefined = found.result
      if (current === undefined) {
        store.add(signature === undefined ? candidate : { id: candidate, signature }, name)
        return done({ id: candidate, conflict: false })
      }
      const conflict = signature !== undefined && typeof current === 'object' && current.signature !== signature
      done({ id: idOf(current)!, conflict })
    }
  })

/** 번호가 일치하는 예약을 지운다. 지운 쪽만 true */
export const takeReservation = (name: string, id: string) =>
  transact<boolean>((store, done) => {
    const found = store.get(name)
    found.onsuccess = () => {
      if (idOf(found.result) !== id) return done(false)
      store.delete(name)
      done(true)
    }
  })
