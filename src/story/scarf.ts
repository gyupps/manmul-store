export const scarfId = 'white-muffler'
type ReadPart = 'question' | 'reply'
const readParts = new Set<ReadPart>()

export function markScarfRead(part: ReadPart) {
  readParts.add(part)
  try { sessionStorage.setItem('scarf-read-' + part, '1') } catch { /* 탭 메모리로 유지 */ }
}

export function showEmptyChair() {
  return (['question', 'reply'] as const).every(part => {
    if (readParts.has(part)) return true
    try { return sessionStorage.getItem('scarf-read-' + part) === '1' } catch { return false }
  })
}

let chairSeen = false
export function hasSeenChair() {
  if (chairSeen) return true
  try { return sessionStorage.getItem('scarf-chair-seen') === '1' } catch { return false }
}
export function markChairSeen() {
  chairSeen = true
  try { sessionStorage.setItem('scarf-chair-seen', '1') } catch { /* 탭 메모리로 유지 */ }
}

const stages = ['원료 준비 중', '원료 수확 완료', '실 제작 완료', '편직 중', '발송 준비']
// 달빛 작업일을 나타내는 이야기용 일정. 실제 천문 예보가 아니다.
export function makingLog(ordered: number, now: number) {
  const lunarMonth = 29.53059 * 86400000
  const anchor = Date.UTC(2025, 0, 13, 22, 27)
  const cycle = Math.ceil((ordered - anchor) / lunarMonth)
  return stages.map((label, index) => {
    const time = anchor + (cycle + index) * lunarMonth
    return { label, time, completed: time <= now }
  })
}
