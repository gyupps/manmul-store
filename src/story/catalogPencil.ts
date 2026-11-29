// 상세를 떠나거나 새로 고치면 다시 처음부터 확인할 수 있다.
export const catalogPencil = { enabled: true, marks: '연필로 그은 짧은 획 세 개.' }
export type PencilState = 'unseen' | 'seed-read' | 'throne-read' | 'marked'

export function turnCatalogPage(state: PencilState, id: string): PencilState {
  if (!catalogPencil.enabled) return 'unseen'
  if (state === 'unseen' && id === 'seed') return 'seed-read'
  if (state === 'seed-read' && id === 'throne') return 'throne-read'
  if (state === 'throne-read' && id === 'seed') return 'marked'
  return state
}
