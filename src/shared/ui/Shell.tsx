import { useEffect, useState } from 'react'
import type { Platform, RemoteKey } from '../platform/types'
import { reduceBack, type BackMode } from './back'
import { moveFocus } from './focus'
import './tokens.css'

const STAGE_CONTROLS = [
  { id: 'primary', label: 'Details' },
  { id: 'secondary', label: 'About' },
] as const

const CONFIRM_CONTROLS = [
  { id: 'stay', label: 'Stay' },
  { id: 'exit', label: 'Exit' },
] as const

function keyName(platform: Platform, code: number): RemoteKey | undefined {
  const names = Object.keys(platform.keys) as RemoteKey[]
  return names.find((name) => platform.keys[name] === code)
}

export function Shell({ platform }: { platform: Platform }) {
  const [mode, setMode] = useState<BackMode>('stage')
  const [focus, setFocus] = useState(0)
  const [activated, setActivated] = useState<string | null>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    platform.registerKeys()
  }, [platform])

  useEffect(() => {
    const update = () => {
      setScale(Math.min(window.innerWidth / 1920, window.innerHeight / 1080))
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const name = keyName(platform, event.keyCode || event.which)
      if (name === undefined) return
      event.preventDefault()
      if (name === 'back') {
        const next = reduceBack(mode, 'back')
        setMode(next.state)
        setFocus(0)
        return
      }
      if (
        name === 'left' ||
        name === 'right' ||
        name === 'up' ||
        name === 'down'
      ) {
        setFocus((current) => moveFocus(current, 2, name))
        return
      }
      const selected =
        mode === 'stage' ? STAGE_CONTROLS[focus] : CONFIRM_CONTROLS[focus]
      if (selected === undefined) return
      if (mode === 'confirm') {
        const next = reduceBack(mode, selected.id === 'stay' ? 'stay' : 'exit')
        setMode(next.state)
        setFocus(0)
        if (next.shouldExit) platform.exit()
        return
      }
      setActivated(selected.label)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [platform, mode, focus])

  return (
    <div className="viewport">
      <div className="stage" style={{ transform: `scale(${scale})` }}>
        <h1 data-platform-name>{platform.name}</h1>
        {mode === 'stage' ? (
          <div className="controls">
            {STAGE_CONTROLS.map((control, index) => (
              <button
                key={control.id}
                type="button"
                className="control"
                data-control={control.id}
                data-focused={focus === index ? 'true' : 'false'}
                onMouseOver={() => setFocus(index)}
              >
                {control.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="dialog" role="dialog" aria-label="Exit confirmation">
            <p>Exit the app?</p>
            <div className="controls">
              {CONFIRM_CONTROLS.map((control, index) => (
                <button
                  key={control.id}
                  type="button"
                  className="control"
                  data-control={control.id}
                  data-focused={focus === index ? 'true' : 'false'}
                  onMouseOver={() => setFocus(index)}
                >
                  {control.label}
                </button>
              ))}
            </div>
          </div>
        )}
        {activated !== null && mode === 'stage' ? (
          <p data-activated={activated}>Selected</p>
        ) : null}
      </div>
    </div>
  )
}
