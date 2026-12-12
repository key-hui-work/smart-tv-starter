import {
  similarIds,
  titleById,
  titlesForGenre,
  type Catalog,
  type Category,
} from '../data/api'
import { moveCursor, type Cursor, type Direction, type Layout } from './focus'
import type { RemoteKey } from '../platform/types'

export const MENU_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'genres', label: 'Genres' },
  { id: 'account', label: 'Account' },
] as const

export const GENRE_COLUMNS = 4

export interface NavState {
  page: 'home' | 'genres' | 'details' | 'account' | 'player'
  titleId: string | null
  genre: string | null
  origin: 'home' | 'genres'
  playerFrom: 'home' | 'details' | null
  confirm: boolean
}

export interface AppState {
  nav: NavState
  cursor: Cursor
  saved: Cursor | null
  profileId: string
  myList: string[]
  notice: string | null
}

export interface Step {
  state: AppState
  exit: boolean
}

export interface BrowseRow {
  id: string
  title: string
  titleIds: string[]
}

const menuHome: Cursor = { zone: 'menu', index: 0, row: 0, col: 0 }

export function initialState(profileId: string): AppState {
  return {
    nav: {
      page: 'home',
      titleId: null,
      genre: null,
      origin: 'home',
      playerFrom: null,
      confirm: false,
    },
    cursor: menuHome,
    saved: null,
    profileId,
    myList: [],
    notice: null,
  }
}

export function browseRows(state: AppState, catalog: Catalog): BrowseRow[] {
  if (state.nav.page === 'home') {
    const rows: BrowseRow[] = catalog.categories.map((category) => ({
      id: category.id,
      title: category.title,
      titleIds: category.titleIds,
    }))
    if (state.myList.length > 0) {
      rows.push({ id: 'mylist', title: 'My List', titleIds: state.myList })
    }
    return rows
  }
  if (state.nav.page === 'details') {
    const title = titleById(catalog, state.nav.titleId)
    if (title === undefined) return []
    return [
      { id: 'episodes', title: 'Episodes', titleIds: ['ep-1', 'ep-2'] },
      {
        id: 'similar',
        title: 'More like this',
        titleIds: similarIds(catalog, title),
      },
    ]
  }
  if (state.nav.page === 'genres' && state.nav.genre !== null) {
    return [
      {
        id: 'genre-row',
        title: state.nav.genre,
        titleIds: titlesForGenre(catalog, state.nav.genre).map(
          (title) => title.id,
        ),
      },
    ]
  }
  return []
}

function selectedGenreIndex(state: AppState, catalog: Catalog): number {
  if (state.nav.genre === null) return 0
  const index = catalog.genres.indexOf(state.nav.genre)
  return index < 0 ? 0 : index
}

export function layoutFor(state: AppState, catalog: Catalog): Layout {
  const rows = browseRows(state, catalog).map((row) => row.titleIds.length)
  const menuIndex =
    state.nav.page === 'account'
      ? 2
      : state.nav.page === 'genres' || state.nav.origin === 'genres'
        ? 1
        : 0
  const base = {
    menu: MENU_ITEMS.length,
    menuIndex,
    genreColumns: GENRE_COLUMNS,
    selectedGenre: selectedGenreIndex(state, catalog),
    dialog: 2,
    rows,
  }
  if (state.nav.page === 'home') {
    return { ...base, hero: 2, genres: 0, account: 0 }
  }
  if (state.nav.page === 'genres') {
    return { ...base, hero: 0, genres: catalog.genres.length, account: 0 }
  }
  if (state.nav.page === 'details') {
    return { ...base, hero: 2, genres: 0, account: 0 }
  }
  if (state.nav.page === 'player') {
    return { ...base, hero: 0, genres: 0, account: 0, rows: [] }
  }
  return {
    ...base,
    hero: 0,
    genres: 0,
    account: catalog.account.profiles.length + 1,
    rows: [],
  }
}

function openConfirm(state: AppState): AppState {
  return {
    ...state,
    nav: { ...state.nav, confirm: true },
    saved: state.cursor,
    cursor: { zone: 'dialog', index: 0, row: 0, col: 0 },
  }
}

function closeConfirm(state: AppState): AppState {
  return {
    ...state,
    nav: { ...state.nav, confirm: false },
    cursor: state.saved === null ? state.cursor : state.saved,
    saved: null,
  }
}

function openDetails(state: AppState, titleId: string): AppState {
  const origin =
    state.nav.page === 'genres'
      ? 'genres'
      : state.nav.page === 'details'
        ? state.nav.origin
        : 'home'
  return {
    ...state,
    notice: null,
    nav: {
      ...state.nav,
      page: 'details',
      titleId,
      origin,
      playerFrom: null,
      confirm: false,
    },
    cursor: { zone: 'hero', index: 0, row: 0, col: 0 },
  }
}

function openPlayer(state: AppState, titleId: string): AppState {
  const playerFrom = state.nav.page === 'details' ? 'details' : 'home'
  return {
    ...state,
    notice: null,
    nav: {
      ...state.nav,
      page: 'player',
      titleId,
      playerFrom,
      confirm: false,
    },
  }
}

function applyBack(state: AppState, catalog: Catalog): AppState {
  if (state.nav.confirm) return closeConfirm(state)
  if (state.nav.page === 'player') {
    if (state.nav.playerFrom === 'details') {
      return {
        ...state,
        nav: { ...state.nav, page: 'details', playerFrom: null },
        cursor: { zone: 'hero', index: 0, row: 0, col: 0 },
      }
    }
    return {
      ...state,
      nav: {
        ...state.nav,
        page: 'home',
        titleId: null,
        playerFrom: null,
        origin: 'home',
      },
      cursor: menuHome,
    }
  }
  if (state.nav.page === 'details') {
    const page = state.nav.origin
    return {
      ...state,
      notice: null,
      nav: { ...state.nav, page, titleId: null, confirm: false },
      cursor: {
        zone: 'menu',
        index: page === 'genres' ? 1 : 0,
        row: 0,
        col: 0,
      },
    }
  }
  if (state.nav.page === 'genres' && state.nav.genre !== null) {
    return {
      ...state,
      nav: { ...state.nav, genre: null },
      cursor: {
        zone: 'genre',
        index: selectedGenreIndex(state, catalog),
        row: 0,
        col: 0,
      },
    }
  }
  if (state.nav.page !== 'home') {
    return {
      ...state,
      notice: null,
      nav: {
        page: 'home',
        titleId: null,
        genre: null,
        origin: 'home',
        playerFrom: null,
        confirm: false,
      },
      cursor: menuHome,
    }
  }
  return openConfirm(state)
}

function titleIdAt(rows: BrowseRow[], cursor: Cursor): string | null {
  const row = rows[cursor.row]
  if (row === undefined) return null
  const id = row.titleIds[cursor.col]
  return id === undefined ? null : id
}

function toggleList(myList: string[], titleId: string): string[] {
  if (myList.indexOf(titleId) !== -1) {
    return myList.filter((id) => id !== titleId)
  }
  return myList.concat(titleId)
}

function applyEnter(state: AppState, catalog: Catalog): Step {
  if (state.nav.confirm) {
    if (state.cursor.index === 0)
      return { state: closeConfirm(state), exit: false }
    return { state, exit: true }
  }

  const { cursor } = state
  if (cursor.zone === 'menu') {
    const item = MENU_ITEMS[cursor.index]
    if (item === undefined || item.id === 'home') {
      return {
        exit: false,
        state: {
          ...state,
          notice: null,
          nav: {
            page: 'home',
            titleId: null,
            genre: null,
            origin: 'home',
            playerFrom: null,
            confirm: false,
          },
          cursor: { zone: 'hero', index: 0, row: 0, col: 0 },
        },
      }
    }
    if (item.id === 'genres') {
      return {
        exit: false,
        state: {
          ...state,
          notice: null,
          nav: {
            page: 'genres',
            titleId: null,
            genre: null,
            origin: 'genres',
            playerFrom: null,
            confirm: false,
          },
          cursor: { zone: 'genre', index: 0, row: 0, col: 0 },
        },
      }
    }
    return {
      exit: false,
      state: {
        ...state,
        notice: null,
        nav: {
          page: 'account',
          titleId: null,
          genre: null,
          origin: 'home',
          playerFrom: null,
          confirm: false,
        },
        cursor: { zone: 'account', index: 0, row: 0, col: 0 },
      },
    }
  }

  if (cursor.zone === 'hero' && state.nav.page === 'home') {
    if (cursor.index === 0) {
      return { state: openPlayer(state, catalog.heroId), exit: false }
    }
    return { state: openDetails(state, catalog.heroId), exit: false }
  }

  if (cursor.zone === 'hero' && state.nav.page === 'details') {
    const titleId = state.nav.titleId
    if (titleId === null) return { state, exit: false }
    if (cursor.index === 0) {
      return { state: openPlayer(state, titleId), exit: false }
    }
    return {
      state: { ...state, myList: toggleList(state.myList, titleId) },
      exit: false,
    }
  }

  if (cursor.zone === 'row') {
    const rows = browseRows(state, catalog)
    const row = rows[cursor.row]
    if (row !== undefined && row.id === 'episodes') {
      const titleId = state.nav.titleId ?? catalog.heroId
      return { state: openPlayer(state, titleId), exit: false }
    }
    const titleId = titleIdAt(rows, cursor)
    if (titleId === null) return { state, exit: false }
    return { state: openDetails(state, titleId), exit: false }
  }

  if (cursor.zone === 'genre') {
    const genre = catalog.genres[cursor.index]
    if (genre === undefined) return { state, exit: false }
    const next = {
      ...state,
      nav: {
        ...state.nav,
        page: 'genres' as const,
        genre,
        origin: 'genres' as const,
      },
    }
    const hasTitles = titlesForGenre(catalog, genre).length > 0
    return {
      exit: false,
      state: {
        ...next,
        cursor: hasTitles
          ? { zone: 'row', index: 0, row: 0, col: 0 }
          : state.cursor,
      },
    }
  }

  if (cursor.zone === 'account') {
    const profile = catalog.account.profiles[cursor.index]
    if (profile !== undefined) {
      return { state: { ...state, profileId: profile.id }, exit: false }
    }
    return { state: openConfirm(state), exit: false }
  }

  return { state, exit: false }
}

export function applyRemote(
  state: AppState,
  key: RemoteKey,
  catalog: Catalog,
): Step {
  if (state.nav.page === 'player' && key !== 'back') {
    return { state, exit: false }
  }
  if (key === 'back') return { state: applyBack(state, catalog), exit: false }
  if (key === 'enter') return applyEnter(state, catalog)
  const direction = key as Direction
  return {
    exit: false,
    state: {
      ...state,
      cursor: moveCursor(state.cursor, direction, layoutFor(state, catalog)),
    },
  }
}

export function activeMenu(state: AppState): (typeof MENU_ITEMS)[number]['id'] {
  if (state.nav.page === 'account') return 'account'
  if (state.nav.page === 'genres' || state.nav.origin === 'genres')
    return 'genres'
  return 'home'
}

export function activeProfileName(catalog: Catalog, profileId: string): string {
  const profile = catalog.account.profiles.find((item) => item.id === profileId)
  if (profile !== undefined) return profile.name
  const first = catalog.account.profiles[0]
  return first === undefined ? catalog.account.name : first.name
}

export type { Category }
