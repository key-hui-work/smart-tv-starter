import type { Catalog } from '../data/api'
import { activeProfileName, type AppState } from './session'
import type { Cursor } from './focus'

export function AccountPage({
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
  const account = catalog.account
  return (
    <div className="stack">
      <h1 className="page-title">Account</h1>
      <p className="account-line" data-account-name>
        {account.name}
      </p>
      <p className="account-line">{account.email}</p>
      <p className="account-line">
        {account.plan} · {account.screens} screens
      </p>
      <p className="meta">
        Watching as {activeProfileName(catalog, state.profileId)}
      </p>
      <div className="account-actions">
        {account.profiles.map((profile, index) => (
          <button
            key={profile.id}
            type="button"
            className="control"
            data-control={`profile-${profile.id}`}
            data-current={state.profileId === profile.id ? 'true' : 'false'}
            data-focused={
              state.cursor.zone === 'account' && state.cursor.index === index
                ? 'true'
                : 'false'
            }
            onMouseOver={() =>
              onHover({ zone: 'account', index, row: 0, col: 0 })
            }
            onClick={() =>
              onActivate({ zone: 'account', index, row: 0, col: 0 })
            }
          >
            {profile.name}
          </button>
        ))}
        <button
          type="button"
          className="control"
          data-control="account-signout"
          data-focused={
            state.cursor.zone === 'account' &&
            state.cursor.index === account.profiles.length
              ? 'true'
              : 'false'
          }
          onMouseOver={() =>
            onHover({
              zone: 'account',
              index: account.profiles.length,
              row: 0,
              col: 0,
            })
          }
          onClick={() =>
            onActivate({
              zone: 'account',
              index: account.profiles.length,
              row: 0,
              col: 0,
            })
          }
        >
          Sign out
        </button>
      </div>
    </div>
  )
}
