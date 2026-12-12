import type { Cursor } from './focus'

export function ExitDialog({
  cursor,
  onHover,
  onActivate,
}: {
  cursor: Cursor
  onHover: (index: number) => void
  onActivate: (index: number) => void
}) {
  return (
    <div className="dialog-backdrop">
      <div className="dialog" role="dialog" aria-label="Exit confirmation">
        <p>Exit the app?</p>
        <div className="controls">
          <button
            type="button"
            className="control"
            data-control="stay"
            data-focused={cursor.index === 0 ? 'true' : 'false'}
            onMouseOver={() => onHover(0)}
            onClick={() => onActivate(0)}
          >
            Stay
          </button>
          <button
            type="button"
            className="control control-primary"
            data-control="exit"
            data-focused={cursor.index === 1 ? 'true' : 'false'}
            onMouseOver={() => onHover(1)}
            onClick={() => onActivate(1)}
          >
            Exit
          </button>
        </div>
      </div>
    </div>
  )
}
