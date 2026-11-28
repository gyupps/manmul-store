import type { ReviewOrder } from '../data/reviewOrder'

export function ReviewOrderSelect({ value, onChange }: { value: ReviewOrder; onChange: (order: ReviewOrder) => void }) {
  return <label>후기 정렬 <select value={value} onChange={e => onChange(e.target.value as ReviewOrder)}>
    <option value="default">기본순</option><option value="newest">최신순</option><option value="oldest">오래된 순</option>
  </select></label>
}
