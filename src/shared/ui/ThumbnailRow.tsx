import { titlesByIds, type Catalog, type Title } from '../data/api'

const CARD_STRIDE = 320
const VISIBLE_CARDS = 4

export function ThumbnailRow({
  id,
  title,
  titleIds,
  catalog,
  focusedCol,
  onHover,
  onActivate,
}: {
  id: string
  title: string
  titleIds: string[]
  catalog: Catalog
  focusedCol: number | null
  onHover: (col: number) => void
  onActivate: (col: number) => void
}) {
  const titles = titlesByIds(catalog, titleIds)
  const col = focusedCol === null ? 0 : focusedCol
  const offset = Math.max(0, col - (VISIBLE_CARDS - 1)) * CARD_STRIDE
  return (
    <section className="row" data-row={id}>
      <h2 className="row-title">{title}</h2>
      <div className="scroller">
        <div
          className="track"
          style={{ transform: `translateX(-${offset}px)` }}
        >
          {titles.map((item, index) => (
            <Thumbnail
              key={item.id}
              title={item}
              focused={focusedCol === index}
              onMouseOver={() => onHover(index)}
              onClick={() => onActivate(index)}
            />
          ))}
        </div>
      </div>
      {titles.length > VISIBLE_CARDS ? (
        <p className="scroll-indicator" data-scroll-indicator={id}>
          {focusedCol === null
            ? `${titles.length} titles`
            : `${focusedCol + 1} of ${titles.length}`}
        </p>
      ) : null}
    </section>
  )
}

function Thumbnail({
  title,
  focused,
  onMouseOver,
  onClick,
}: {
  title: Title
  focused: boolean
  onMouseOver: () => void
  onClick: () => void
}) {
  const genre = title.genres[0]
  return (
    <button
      type="button"
      className="card"
      style={{ backgroundColor: title.color }}
      data-control={`card-${title.id}`}
      data-focused={focused ? 'true' : 'false'}
      onMouseOver={onMouseOver}
      onClick={onClick}
    >
      <span className="card-title">{title.name}</span>
      {genre === undefined ? null : <span className="card-genre">{genre}</span>}
    </button>
  )
}
