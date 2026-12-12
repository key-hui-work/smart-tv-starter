import type { Catalog } from '../data/api'
import {
  MENU_ITEMS,
  activeMenu,
  activeProfileName,
  type AppState,
} from './session'
import type { Cursor } from './focus'

export function SideNav({
  catalog,
  state,
  platformName,
  onHover,
  onActivate,
}: {
  catalog: Catalog
  state: AppState
  platformName: string
  onHover: (cursor: Cursor) => void
  onActivate: (cursor: Cursor) => void
}) {
  const current = activeMenu(state)
  const open = state.cursor.zone === 'menu'
  return (
    <nav
      className="sidenav"
      data-open={open ? 'true' : 'false'}
      aria-label="Sections"
    >
      <div className="brand">STARTER</div>
      {MENU_ITEMS.map((item, index) => (
        <button
          key={item.id}
          type="button"
          className="nav-item"
          data-control={`menu-${item.id}`}
          data-current={current === item.id ? 'true' : 'false'}
          data-focused={
            state.cursor.zone === 'menu' && state.cursor.index === index
              ? 'true'
              : 'false'
          }
          onMouseOver={() => onHover({ zone: 'menu', index, row: 0, col: 0 })}
          onClick={() => onActivate({ zone: 'menu', index, row: 0, col: 0 })}
        >
          <span className="mark">{item.label.slice(0, 1)}</span>
          <span className="label">{item.label}</span>
        </button>
      ))}
      <div className="who">
        <p className="who-name">
          {activeProfileName(catalog, state.profileId)}
        </p>
        <p className="platform-name" data-platform-name>
          {platformName}
        </p>
      </div>
    </nav>
  )
}
