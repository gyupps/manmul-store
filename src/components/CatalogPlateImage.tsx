import { useId } from 'react'
import { plateStatus, type CatalogPlate } from '../data/paperCatalog'
import { CatalogWord } from './CatalogWord'
import { catalogLayout as layout } from './catalogLayout'

export function CatalogPlateImage({ plate, marked }: { plate: CatalogPlate; marked: boolean }) {
  const paperId = useId()
  const grainId = useId()
  const store = plate.id === 'store'
  const paperOutline = store ? layout.tornEdge + ' V0 H0 Z' : 'M0 0H600V820H0Z'
  return (
    <svg aria-hidden="true" focusable="false" className="catalog-print" viewBox={`0 0 ${layout.width} ${layout.height}`}>
      <defs>
        <linearGradient id={paperId}>
          <stop stopColor="#b7a687" /><stop offset=".035" stopColor="#e1d2b6" />
          <stop offset=".16" stopColor="#ede1c9" /><stop offset=".86" stopColor="#f1e5cf" />
          <stop offset="1" stopColor="#d5c5a6" />
        </linearGradient>
        <pattern id={grainId} width="47" height="37" patternUnits="userSpaceOnUse">
          <path d="M3 8 l2 -.2 m20 13 l1.3 .7 m12 -19 l1.1 .2 M8 33 l.7 .2" fill="none" stroke="#675940" strokeWidth=".65" />
        </pattern>
      </defs>
      {store && <path d={layout.tornEdge} fill="none" stroke="#bba88c" strokeWidth="3" transform="translate(0 1.5)" />}
      <path d={paperOutline} fill={`url(#${paperId})`} />
      <path d={paperOutline} fill={`url(#${grainId})`} opacity=".23" />
      {store && <path d={layout.tornEdge} fill="none" stroke="#f8eed5" strokeWidth="1.6" />}
      <path d="M 48 57 H 552 M 48 61 H 552" stroke="#827254" strokeWidth="1" fill="none" />
      {!store && <path d="M48 756 H552" stroke="#827254" fill="none" />}
      <image href={`/images/catalog/${plate.id}.webp`} x={layout.art.x} y={layout.art.y}
        width={layout.art.size} height={layout.art.size} preserveAspectRatio="xMidYMid meet" className="catalog-engraving" />
      <g fill="#332c22">
        <text x="48" y="43" className="catalog-running-head">만물상점　상품목록</text>
        <text x="552" y="43" textAnchor="end" className="catalog-running-head">{plate.section}{store && `　${plate.folio}`}</text>
        {plate.title
          ? <text x={layout.margin} y={layout.titleY} className="catalog-plate-title">{plate.title}</text>
          : <svg x={layout.margin} y="84" width="170" height="42" viewBox="0 0 120 30"><CatalogWord /></svg>}
        <text x="552" y="111" textAnchor="end" className="catalog-stock">{plateStatus(plate)}</text>
        {store && <text x={layout.sign.x} y={layout.sign.y} fontSize={layout.sign.fontSize} textAnchor="middle">만물상점</text>}
        <text x={layout.margin} y={layout.directionsY} className="catalog-directions">
          {plate.directions.map((line, index) => <tspan key={line} x={layout.margin} dy={index ? layout.directionsLeading : 0}>{line}</tspan>)}
        </text>
        {plate.marginalia.length > 0 && <>
          <path d="M 62 643 Q 116 641 150 642" stroke="#8c7960" strokeWidth=".9" fill="none" />
          <text x="67" y={layout.noteY} className="catalog-pencil-note" transform="rotate(-2 67 682)">
            {plate.marginalia.map((line, index) => <tspan key={line} x="67" dy={index ? layout.noteLeading : 0}>{line}</tspan>)}
          </text>
        </>}
        {plate.id === 'seed' && marked &&
          <path d="M 431 692 l -4 14 m 13 -15 l -5 15 m 14 -17 l -5 15" stroke="#66513d" strokeWidth="1.8" fill="none" />}
        {!store && <text className="catalog-folio" x="300" y="789" textAnchor="middle">—　{plate.folio}　—</text>}
      </g>
    </svg>
  )
}
