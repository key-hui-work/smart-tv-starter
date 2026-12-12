import { titleById, titleFacts, type Catalog } from '../data/api'
import type { Cursor } from './focus'
import { Hero } from './Hero'
import { browseRows, type AppState } from './session'
import { ThumbnailRow } from './ThumbnailRow'

export function DetailsPage({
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
  const title = titleById(catalog, state.nav.titleId)
  const rows = browseRows(state, catalog)
  const listed = title !== undefined && state.myList.indexOf(title.id) !== -1
  const shift = state.cursor.zone === 'row' ? 640 : 0
  if (title === undefined)
    return <h1 className="page-title">Title unavailable</h1>
  const facts = titleFacts(title)
  return (
    <div className="stack" style={{ transform: `translateY(-${shift}px)` }}>
      <Hero
        title={title}
        eyebrow="Details"
        details
        actions={[
          { id: 'details-play', label: 'Play' },
          { id: 'details-list', label: listed ? 'In My List' : 'My List' },
        ]}
        focusedIndex={state.cursor.zone === 'hero' ? state.cursor.index : null}
        onHover={(index) => onHover({ zone: 'hero', index, row: 0, col: 0 })}
        onActivate={(index) =>
          onActivate({ zone: 'hero', index, row: 0, col: 0 })
        }
      />
      <dl className="facts">
        <div>
          <dt>Director</dt>
          <dd data-director>{facts.director}</dd>
        </div>
        <div>
          <dt>Audio</dt>
          <dd>{facts.audio}</dd>
        </div>
        <div>
          <dt>Subtitles</dt>
          <dd>{facts.subtitles}</dd>
        </div>
      </dl>
      {rows.map((row, rowIndex) =>
        row.id === 'episodes' ? (
          <section key={row.id} className="row" data-row="episodes">
            <h2 className="row-title">Episodes</h2>
            <div className="controls">
              {facts.episodes.map((episode, index) => (
                <button
                  key={episode.id}
                  type="button"
                  className="control episode"
                  data-control={`episode-${index}`}
                  data-focused={
                    state.cursor.zone === 'row' &&
                    state.cursor.row === rowIndex &&
                    state.cursor.col === index
                      ? 'true'
                      : 'false'
                  }
                  onMouseOver={() =>
                    onHover({
                      zone: 'row',
                      index: 0,
                      row: rowIndex,
                      col: index,
                    })
                  }
                  onClick={() =>
                    onActivate({
                      zone: 'row',
                      index: 0,
                      row: rowIndex,
                      col: index,
                    })
                  }
                >
                  {episode.name}
                  <span className="card-genre">{episode.duration}</span>
                </button>
              ))}
            </div>
          </section>
        ) : (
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
        ),
      )}
    </div>
  )
}
