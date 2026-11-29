import { useEffect, useState, type FormEvent } from 'react'
import { ProductView } from '../components/ProductView'
import { categories, formatPrice, productName } from '../data'
import {
  applyBestRanks, getProduct, importSeedProducts, inputToFields, linkProductImages, listAllProducts, newProductId, saveProduct,
  validateProduct, type ProductInput,
} from '../store/adminProducts'
import { reloadCatalog } from '../store/catalog'
import { recheckAdmin, useSession } from '../store/session'
import type { Product, Visibility } from '../types'

const labels: Record<Visibility, string> = { draft: '초안', public: '공개', hidden: '숨김' }

// 메뉴를 숨기는 것과 별개로, 실제 읽기·쓰기 권한은 firestore.rules가 검사한다.
export function AdminPage({ path }: { path: string }) {
  const { ready, user, admin } = useSession()

  if (!ready || admin === 'checking') return <p className="section empty" role="status">권한을 확인하는 중입니다.</p>
  if (!user) return <Gate message="관리자 계정으로 로그인해 주세요." />
  if (!user.emailVerified) return <Gate message="이메일 인증을 마쳐야 상품을 관리할 수 있습니다." />
  if (admin === 'error') {
    return (
      <Gate message="권한을 확인하지 못했습니다. 연결 상태를 확인해 주세요.">
        <button type="button" onClick={() => recheckAdmin()}>다시 확인</button>
      </Gate>
    )
  }
  if (admin === 'no') {
    return (
      <Gate message="이 계정에는 상품 관리 권한이 없습니다.">
        <p className="sub">내 계정 UID: <code>{user.uid}</code></p>
        <button type="button" onClick={() => recheckAdmin()}>다시 확인</button>
      </Gate>
    )
  }

  if (path === '/admin') return <AdminList />
  if (path === '/admin/new') return <NewProduct />
  if (path.startsWith('/admin/edit/')) return <EditProduct id={path.slice('/admin/edit/'.length)} />
  return <Gate message="없는 관리 화면입니다." />
}

function Gate({ message, children }: { message: string; children?: React.ReactNode }) {
  return (
    <section className="section empty">
      <h1>상품 관리</h1>
      <p>{message}</p>
      {children}
      <p><a href="#/account">계정 화면으로</a></p>
    </section>
  )
}

function AdminList() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    listAllProducts()
      .then((items) => { if (active) setProducts(items) })
      .catch((caught) => {
        console.warn('관리자 상품 조회 실패', caught)
        if (active) setError('상품 목록을 불러오지 못했습니다.')
      })
    return () => { active = false }
  }, [version])

  const runImport = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { added, skipped } = await importSeedProducts()
      setNotice(`${added}개를 가져왔습니다. 이미 있던 ${skipped}개는 그대로 두었습니다.`)
      await reloadCatalog()
    } catch (caught) {
      console.warn('상품 가져오기 실패', caught)
      setError('가져오지 못했습니다. 다시 실행해도 중복되지 않습니다.')
    } finally {
      setVersion((value) => value + 1)
      setBusy(false)
    }
  }

  const runLink = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { linked, kept } = await linkProductImages()
      setNotice(`이미지 ${linked}개를 연결했습니다. 이미 지정된 ${kept}개는 그대로 두었습니다.`)
      await reloadCatalog()
    } catch (caught) {
      console.warn('이미지 연결 실패', caught)
      setError('이미지를 연결하지 못했습니다. 다시 눌러도 안전합니다.')
    } finally {
      setVersion((value) => value + 1)
      setBusy(false)
    }
  }

  const runRank = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { changed, missing } = await applyBestRanks()
      setNotice(`BEST 순위 ${changed}개를 바꿨습니다.${missing ? ` 저장되지 않은 상품 ${missing}개는 건너뛰었습니다.` : ''}`)
      await reloadCatalog()
    } catch (caught) {
      console.warn('BEST 순위 적용 실패', caught)
      setError('순위를 적용하지 못했습니다. 다시 눌러도 안전합니다.')
    } finally {
      setVersion((value) => value + 1)
      setBusy(false)
    }
  }

  return (
    <section className="section">
      <h1>상품 관리</h1>
      <div className="actions admin-toolbar">
        <a className="button" href="#/admin/new">새 상품 등록</a>
        <button type="button" disabled={busy} onClick={runImport}>기존 상품 가져오기</button>
        <button type="button" disabled={busy} onClick={runLink}>상품 이미지 연결</button>
        <button type="button" disabled={busy} onClick={runRank}>BEST 순위 적용</button>
      </div>
      <p role="status">{notice}</p>
      {error && <p role="alert">{error}</p>}
      {!products ? (
        !error && <p className="empty" role="status">상품을 불러오는 중입니다.</p>
      ) : products.length === 0 ? (
        <p className="empty">저장된 상품이 없습니다. 처음이라면 ‘기존 상품 가져오기’를 눌러 주세요.</p>
      ) : (
        <ul className="admin-list">
          {products.map((product) => (
            <li key={product.id}>
              <span className="sub">{labels[product.visibility!]}</span>
              <a href={`#/admin/edit/${product.id}`}>{productName(product)}</a>
              <span>{formatPrice(product.price)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function NewProduct() {
  // 같은 화면에서 다시 저장해도 상품이 늘지 않도록 ID를 한 번만 만든다.
  const [id] = useState(newProductId)
  return <ProductForm id={id} />
}

function EditProduct({ id }: { id: string }) {
  const [product, setProduct] = useState<Product | null | undefined>(undefined)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getProduct(id).then(setProduct).catch((error) => {
      console.warn('상품 조회 실패', error)
      setFailed(true)
    })
  }, [id])

  if (failed) return <Gate message="상품을 불러오지 못했습니다." />
  if (product === undefined) return <p className="section empty" role="status">상품을 불러오는 중입니다.</p>
  if (!product) return <Gate message="저장된 상품이 없습니다." />
  return <ProductForm id={id} product={product} />
}

function ProductForm({ id, product }: { id: string; product?: Product }) {
  const [input, setInput] = useState<ProductInput>({
    name: product?.name ?? '',
    price: product?.price?.toString() ?? '',
    categoryId: product?.categoryId ?? '',
    description: product?.description ?? '',
    imagePath: product?.imagePath ?? '',
  })
  const [visibility, setVisibility] = useState<Visibility>(product?.visibility ?? 'draft')
  const [saved, setSaved] = useState(Boolean(product))
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const change = (field: keyof ProductInput) => (event: { target: { value: string } }) => {
    setInput({ ...input, [field]: event.target.value })
    setNotice('')
  }

  const save = async (next: Visibility) => {
    const invalid = validateProduct(input, id)
    setError(invalid)
    setNotice('')
    if (invalid) return
    setBusy(true)
    try {
      await saveProduct(id, input, next)
      setVisibility(next)
      setSaved(true)
      setNotice(`저장했습니다. 현재 상태: ${labels[next]}`)
      await reloadCatalog()
    } catch (caught) {
      console.warn('상품 저장 실패', caught)
      setError('저장하지 못했습니다. 권한과 연결 상태를 확인해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save(visibility)
  }

  return (
    <section className="section">
      <p className="sub"><a href="#/admin">상품 관리</a> / {product ? '상품 수정' : '새 상품'}</p>
      <h1>{product ? '상품 수정' : '새 상품 등록'}</h1>
      <p>상태: <strong>{saved ? labels[visibility] : '저장 전'}</strong> <span className="sub">상품 ID {id}</span></p>

      <form className="admin-form" onSubmit={submit} noValidate>
        <label>
          상품명
          <input name="name" value={input.name} onChange={change('name')} maxLength={100} />
        </label>
        <label>
          가격(원)
          <input name="price" inputMode="numeric" value={input.price} onChange={change('price')} />
        </label>
        <label>
          분류
          <select name="categoryId" value={input.categoryId} onChange={change('categoryId')}>
            <option value="">선택</option>
            {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label>
          설명
          <textarea name="description" rows={8} value={input.description} onChange={change('description')} maxLength={5000} />
        </label>
        <label>
          이미지 경로 (선택)
          <input name="imagePath" value={input.imagePath} onChange={change('imagePath')} placeholder="/images/products/파일명.jpg" />
        </label>
        {error && <p role="alert">{error}</p>}
        <p role="status">{notice}</p>
        <div className="actions">
          <button type="submit" disabled={busy}>{visibility === 'draft' ? '초안 저장' : '저장'}</button>
          <button type="button" aria-pressed={preview} onClick={() => setPreview(!preview)}>미리보기</button>
          {visibility === 'public'
            ? <button type="button" disabled={busy} onClick={() => save('hidden')}>숨기기</button>
            : <button type="button" disabled={busy} onClick={() => save('public')}>공개하기</button>}
        </div>
      </form>

      {preview && (
        <section className="section preview" aria-label="미리보기">
          <p className="sub">미리보기 · 저장하지 않은 입력도 반영됩니다.</p>
          <ProductView product={{ ...product, id, ...inputToFields(input), price: input.price.trim() ? Number(input.price) || 0 : null }} />
        </section>
      )}
    </section>
  )
}
