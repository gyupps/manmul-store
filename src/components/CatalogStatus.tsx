import { reloadCatalog } from '../store/catalog'

// 상품을 아직 보여 줄 수 없을 때: 불러오는 중과 조회 실패를 구분한다.
export function CatalogStatus({ status }: { status: 'loading' | 'error' }) {
  if (status === 'loading') return <p className="empty" role="status">상품을 불러오는 중입니다.</p>
  return (
    <div className="empty">
      <p role="alert">상품을 불러오지 못했습니다.</p>
      <button type="button" onClick={() => reloadCatalog()}>다시 시도</button>
    </div>
  )
}
