import { describe, expect, it } from 'vitest'
import { fetchCatalog, type Catalog } from '../../src/shared/data/api'
import { moveCursor, type Layout } from '../../src/shared/ui/focus'
import { applyRemote, initialState } from '../../src/shared/ui/session'

const homeLayout: Layout = {
  menu: 3,
  menuIndex: 0,
  hero: 2,
  rows: [8, 2],
  genres: 0,
  genreColumns: 4,
  selectedGenre: 0,
  account: 0,
  dialog: 2,
}

describe('moveCursor', () => {
  const menu = { zone: 'menu' as const, index: 0, row: 0, col: 0 }

  it('moves from the menu into the hero, then into a row', () => {
    const hero = moveCursor(menu, 'right', homeLayout)
    expect(hero.zone).toBe('hero')
    expect(moveCursor(hero, 'right', homeLayout).index).toBe(1)
    const row = moveCursor(hero, 'down', homeLayout)
    expect(row).toMatchObject({ zone: 'row', row: 0, col: 0 })
  })

  it('clamps the column when the next row is shorter', () => {
    const cursor = { zone: 'row' as const, index: 0, row: 0, col: 5 }
    expect(moveCursor(cursor, 'down', homeLayout)).toMatchObject({
      zone: 'row',
      row: 1,
      col: 1,
    })
  })

  it('returns to the menu from the first card', () => {
    const cursor = { zone: 'row' as const, index: 0, row: 0, col: 0 }
    expect(moveCursor(cursor, 'left', homeLayout).zone).toBe('menu')
  })

  it('keeps genre movement on the grid', () => {
    const layout: Layout = {
      ...homeLayout,
      menuIndex: 1,
      hero: 0,
      rows: [],
      genres: 6,
    }
    const third = { zone: 'genre' as const, index: 2, row: 0, col: 0 }
    expect(moveCursor(third, 'down', layout).index).toBe(2)
    expect(moveCursor({ ...third, index: 4 }, 'left', layout)).toMatchObject({
      zone: 'menu',
      index: 1,
    })
    expect(
      moveCursor({ ...third, index: 4 }, 'down', { ...layout, rows: [3] }).zone,
    ).toBe('row')
  })
})

describe('applyRemote', () => {
  let catalog: Catalog

  it('loads the simulated catalog', async () => {
    catalog = await fetchCatalog()
    expect(catalog.heroId).toBe('night-ferry')
    expect(catalog.categories.length).toBeGreaterThan(1)
    expect(catalog.genres).toContain('Action')
    expect(catalog.account.profiles.length).toBeGreaterThan(1)
  })

  it('plays the hero and opens details from the second hero action', async () => {
    catalog = await fetchCatalog()
    const play = applyRemote(initialState('alex'), 'right', catalog).state
    const playing = applyRemote(play, 'enter', catalog)
    expect(playing.state.nav).toMatchObject({
      page: 'player',
      titleId: 'night-ferry',
      playerFrom: 'home',
    })
    const back = applyRemote(playing.state, 'back', catalog)
    expect(back.state.nav.page).toBe('home')
    const detailsButton = applyRemote(play, 'right', catalog).state
    const opened = applyRemote(detailsButton, 'enter', catalog)
    expect(opened.state.nav).toMatchObject({
      page: 'details',
      titleId: 'night-ferry',
      origin: 'home',
    })
    const returned = applyRemote(opened.state, 'back', catalog)
    expect(returned.state.nav.page).toBe('home')
    expect(returned.exit).toBe(false)
  })

  it('opens the exit confirmation only from home', async () => {
    catalog = await fetchCatalog()
    const confirm = applyRemote(initialState('alex'), 'back', catalog)
    expect(confirm.state.nav.confirm).toBe(true)
    expect(confirm.exit).toBe(false)
    const stay = applyRemote(confirm.state, 'enter', catalog)
    expect(stay.state.nav.confirm).toBe(false)
    const again = applyRemote(stay.state, 'back', catalog).state
    const exit = applyRemote(
      { ...again, cursor: { ...again.cursor, index: 1 } },
      'enter',
      catalog,
    )
    expect(exit.exit).toBe(true)
  })

  it('selects a genre, opens a title, and walks back to that genre', async () => {
    catalog = await fetchCatalog()
    const genres = applyRemote(
      {
        ...initialState('alex'),
        cursor: { zone: 'menu', index: 1, row: 0, col: 0 },
      },
      'enter',
      catalog,
    ).state
    expect(genres.nav.page).toBe('genres')
    const row = applyRemote(genres, 'enter', catalog).state
    expect(row.nav.genre).toBe('Action')
    expect(row.cursor.zone).toBe('row')
    const details = applyRemote(row, 'enter', catalog).state
    expect(details.nav).toMatchObject({ page: 'details', origin: 'genres' })
    const restored = applyRemote(details, 'back', catalog).state
    expect(restored.nav.page).toBe('genres')
    expect(restored.nav.genre).toBe('Action')
  })
})
