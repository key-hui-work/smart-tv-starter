import type { Catalog } from '../data/api'
import type { Cursor } from './focus'
import { browseRows, type AppState } from './session'
import { ThumbnailRow } from './ThumbnailRow'

export function GenresPage({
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
  const rows = browseRows(state, catalog)
  const shift = state.cursor.zone === 'row' ? 420 : 0
  return (
    <div className="stack" style={{ transform: `translateY(-${shift}px)` }}>
      <h1 className="page-title">Genres</h1>
      <div className="genre-grid">
        {catalog.genres.map((genre, index) => (
          <button
            key={genre}
            type="button"
            className="genre-tile"
            data-control={`genre-${genre}`}
            data-current={state.nav.genre === genre ? 'true' : 'false'}
            data-focused={
              state.cursor.zone === 'genre' && state.cursor.index === index
                ? 'true'
                : 'false'
            }
            onMouseOver={() =>
              onHover({ zone: 'genre', index, row: 0, col: 0 })
            }
            onClick={() => onActivate({ zone: 'genre', index, row: 0, col: 0 })}
          >
            {genre}
          </button>
        ))}
      </div>
      {rows.map((row) => (
        <ThumbnailRow
          key={row.id}
          id={row.id}
          title={row.title}
          titleIds={row.titleIds}
          catalog={catalog}
          focusedCol={state.cursor.zone === 'row' ? state.cursor.col : null}
          onHover={(col) => onHover({ zone: 'row', index: 0, row: 0, col })}
          onActivate={(col) =>
            onActivate({ zone: 'row', index: 0, row: 0, col })
          }
        />
      ))}
    </div>
  )
}
