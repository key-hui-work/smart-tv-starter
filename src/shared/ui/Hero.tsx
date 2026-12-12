import type { Title } from '../data/api'

export function Hero({
  title,
  eyebrow,
  actions,
  focusedIndex,
  details,
  onHover,
  onActivate,
}: {
  title: Title
  eyebrow: string
  actions: { id: string; label: string }[]
  focusedIndex: number | null
  details?: boolean
  onHover: (index: number) => void
  onActivate: (index: number) => void
}) {
  const genre = title.genres[0]
  return (
    <section
      className={details ? 'hero hero-details' : 'hero'}
      style={{ backgroundColor: title.color }}
    >
      <div className="hero-shade" />
      <div className="hero-copy">
        <p className="eyebrow">
          {eyebrow}
          {genre === undefined ? '' : ` · ${genre}`}
        </p>
        <h1 className="hero-title" data-hero-title>
          {title.name}
        </h1>
        <p className="meta">
          {title.year} · {title.rating} · {title.duration} · {title.match}%
          match
        </p>
        <p className="synopsis">{title.synopsis}</p>
        {details ? <p className="cast">{title.cast.join(', ')}</p> : null}
        <div className="controls">
          {actions.map((action, index) => (
            <button
              key={action.id}
              type="button"
              className={index === 0 ? 'control control-primary' : 'control'}
              data-control={action.id}
              data-focused={focusedIndex === index ? 'true' : 'false'}
              onMouseOver={() => onHover(index)}
              onClick={() => onActivate(index)}
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
