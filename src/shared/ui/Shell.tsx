import { useEffect, useRef, useState } from 'react'
import { fetchCatalog, titleById, type Catalog } from '../data/api'
import type { Platform, RemoteKey } from '../platform/types'
import { AccountPage } from './AccountPage'
import { DetailsPage } from './DetailsPage'
import { ExitDialog } from './ExitDialog'
import type { Cursor } from './focus'
import { GenresPage } from './GenresPage'
import { HomePage } from './HomePage'
import { PlayerPage } from './PlayerPage'
import { SideNav } from './SideNav'
import { applyRemote, initialState, type AppState } from './session'
import './tokens.css'

function keyName(platform: Platform, code: number): RemoteKey | undefined {
  const names = Object.keys(platform.keys) as RemoteKey[]
  return names.find((name) => platform.keys[name] === code)
}

export function Shell({ platform }: { platform: Platform }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [state, setState] = useState<AppState>(() => initialState('alex'))
  const [scale, setScale] = useState(1)
  const videoRef = useRef<HTMLVideoElement>(null)

  const togglePlayback = () => {
    const node = videoRef.current
    if (node === null) return
    if (node.paused) void node.play()
    else node.pause()
  }

  useEffect(() => {
    platform.registerKeys()
  }, [platform])

  useEffect(() => {
    let live = true
    void fetchCatalog().then((next) => {
      if (live) setCatalog(next)
    })
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    const update = () => {
      setScale(Math.min(window.innerWidth / 1920, window.innerHeight / 1080))
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  useEffect(() => {
    if (catalog === null) return
    const onKey = (event: KeyboardEvent) => {
      const name = keyName(platform, event.keyCode || event.which)
      if (name === undefined) return
      event.preventDefault()
      if (state.nav.page === 'player' && name === 'enter') {
        togglePlayback()
        return
      }
      const step = applyRemote(state, name, catalog)
      setState(step.state)
      if (step.exit) platform.exit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [catalog, platform, state])

  const stageStyle = { transform: `scale(${scale})` }
  if (catalog === null) {
    return (
      <div className="viewport">
        <div className="stage" style={stageStyle}>
          <p className="loading" data-loading>
            Loading
          </p>
          <span data-platform-name>{platform.name}</span>
        </div>
      </div>
    )
  }

  const hover = (cursor: Cursor) => {
    if (state.nav.confirm && cursor.zone !== 'dialog') return
    setState((current) => ({ ...current, cursor }))
  }
  const activate = (cursor: Cursor) => {
    if (catalog === null) return
    const step = applyRemote({ ...state, cursor }, 'enter', catalog)
    setState(step.state)
    if (step.exit) platform.exit()
  }
  const closePlayer = () => {
    if (catalog === null) return
    const step = applyRemote(state, 'back', catalog)
    setState(step.state)
  }
  const playing = titleById(catalog, state.nav.titleId)

  return (
    <div className="viewport">
      <div className="stage" style={stageStyle} data-page={state.nav.page}>
        <SideNav
          catalog={catalog}
          state={state}
          platformName={platform.name}
          onHover={hover}
          onActivate={activate}
        />
        <main
          className="main"
          data-inert={state.nav.confirm ? 'true' : 'false'}
        >
          {state.nav.page === 'home' ? (
            <HomePage
              catalog={catalog}
              state={state}
              onHover={hover}
              onActivate={activate}
            />
          ) : null}
          {state.nav.page === 'genres' ? (
            <GenresPage
              catalog={catalog}
              state={state}
              onHover={hover}
              onActivate={activate}
            />
          ) : null}
          {state.nav.page === 'details' ? (
            <DetailsPage
              catalog={catalog}
              state={state}
              onHover={hover}
              onActivate={activate}
            />
          ) : null}
          {state.nav.page === 'account' ? (
            <AccountPage
              catalog={catalog}
              state={state}
              onHover={hover}
              onActivate={activate}
            />
          ) : null}
          {state.nav.page === 'player' && playing !== undefined ? (
            <PlayerPage
              title={playing}
              videoRef={videoRef}
              onToggle={togglePlayback}
              onClose={closePlayer}
            />
          ) : null}
        </main>
        {state.nav.confirm ? (
          <ExitDialog
            cursor={state.cursor}
            onHover={(index) =>
              hover({ zone: 'dialog', index, row: 0, col: 0 })
            }
            onActivate={(index) =>
              activate({ zone: 'dialog', index, row: 0, col: 0 })
            }
          />
        ) : null}
      </div>
    </div>
  )
}
