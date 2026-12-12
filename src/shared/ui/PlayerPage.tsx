import { useEffect, type RefObject } from 'react'
import { SAMPLE_VIDEO, type Title } from '../data/api'

export function PlayerPage({
  title,
  videoRef,
  onToggle,
  onClose,
}: {
  title: Title
  videoRef: RefObject<HTMLVideoElement | null>
  onToggle: () => void
  onClose: () => void
}) {
  useEffect(() => {
    const node = videoRef.current
    if (node === null) return
    const pending = node.play()
    if (pending !== undefined) {
      void pending.catch(() => {
        node.muted = true
        void node.play()
      })
    }
  }, [videoRef, title.id])

  return (
    <div className="player" data-player>
      <video
        ref={videoRef}
        src={SAMPLE_VIDEO.src}
        controls
        playsInline
        data-sample={SAMPLE_VIDEO.label}
      />
      <div className="player-bar">
        <h1 className="page-title">{title.name}</h1>
        <p className="meta">
          Sample clip: {SAMPLE_VIDEO.label} ({SAMPLE_VIDEO.license})
        </p>
        <div className="controls">
          <button
            type="button"
            className="control control-primary"
            data-control="player-toggle"
            onClick={onToggle}
          >
            Play or pause
          </button>
          <button
            type="button"
            className="control"
            data-control="player-close"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
