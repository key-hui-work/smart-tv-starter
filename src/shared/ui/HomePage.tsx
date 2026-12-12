import { titleById, type Catalog } from '../data/api'
import type { Cursor } from './focus'
import { Hero } from './Hero'
import { browseRows, type AppState } from './session'
import { ThumbnailRow } from './ThumbnailRow'

const HERO_SHIFT = 480
const ROW_PITCH = 250

export function HomePage({
  catalog,
  state,
  onHover,
  onActivate,
}: {
  catalog: Catalog
  state: AppState
  onHover: (cursor: Cursor) => void
  onActivate: (cursor: Cursor) => void
}) {
  const hero = titleById(catalog, catalog.heroId)
  const rows = browseRows(state, catalog)
  const shift =
    state.cursor.zone === 'row'
      ? HERO_SHIFT + Math.max(0, state.cursor.row - 1) * ROW_PITCH
      : 0
  if (hero === undefined) return null
  return (
    <div className="stack" style={{ transform: `translateY(-${shift}px)` }}>
      <Hero
        title={hero}
        eyebrow="Featured"
        actions={[
          { id: 'hero-play', label: 'Play' },
          { id: 'hero-info', label: 'Details' },
        ]}
        focusedIndex={state.cursor.zone === 'hero' ? state.cursor.index : null}
        onHover={(index) => onHover({ zone: 'hero', index, row: 0, col: 0 })}
        onActivate={(index) =>
          onActivate({ zone: 'hero', index, row: 0, col: 0 })
        }
      />
      {rows.map((row, rowIndex) => (
        <ThumbnailRow
          key={row.id}
          id={row.id}
          title={row.title}
          titleIds={row.titleIds}
          catalog={catalog}
          focusedCol={
            state.cursor.zone === 'row' && state.cursor.row === rowIndex
              ? state.cursor.col
              : null
          }
          onHover={(col) =>
            onHover({ zone: 'row', index: 0, row: rowIndex, col })
          }
          onActivate={(col) =>
            onActivate({ zone: 'row', index: 0, row: rowIndex, col })
          }
        />
      ))}
    </div>
  )
}
