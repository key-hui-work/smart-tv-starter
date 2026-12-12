export type Direction = 'left' | 'right' | 'up' | 'down'

export type FocusZone = 'menu' | 'hero' | 'row' | 'genre' | 'account' | 'dialog'

export interface Cursor {
  zone: FocusZone
  index: number
  row: number
  col: number
}

export interface Layout {
  menu: number
  menuIndex: number
  hero: number
  rows: number[]
  genres: number
  genreColumns: number
  selectedGenre: number
  account: number
  dialog: number
}

export function moveFocus(
  index: number,
  count: number,
  direction: Direction,
): number {
  if (count <= 0) return 0
  const delta = direction === 'left' || direction === 'up' ? -1 : 1
  return (index + delta + count) % count
}

function clamp(index: number, count: number): number {
  if (count <= 0) return 0
  if (index < 0) return 0
  if (index >= count) return count - 1
  return index
}

function rowLength(layout: Layout, row: number): number {
  const length = layout.rows[row]
  return length === undefined ? 0 : length
}

export function menuCursor(layout: Layout): Cursor {
  return {
    zone: 'menu',
    index: clamp(layout.menuIndex, layout.menu),
    row: 0,
    col: 0,
  }
}

function enterContent(layout: Layout): Cursor {
  if (layout.hero > 0) return { zone: 'hero', index: 0, row: 0, col: 0 }
  if (layout.genres > 0) return { zone: 'genre', index: 0, row: 0, col: 0 }
  if (layout.rows.length > 0) return { zone: 'row', index: 0, row: 0, col: 0 }
  if (layout.account > 0) return { zone: 'account', index: 0, row: 0, col: 0 }
  return menuCursor(layout)
}

function moveGenre(
  cursor: Cursor,
  direction: Direction,
  layout: Layout,
): Cursor {
  const columns = Math.max(1, layout.genreColumns)
  const count = layout.genres
  if (count <= 0) return menuCursor(layout)
  const col = cursor.index % columns
  const row = Math.floor(cursor.index / columns)
  const lastRow = Math.floor((count - 1) / columns)
  if (direction === 'left') {
    if (col === 0) return menuCursor(layout)
    return { ...cursor, index: cursor.index - 1 }
  }
  if (direction === 'right') {
    if (col === columns - 1 || cursor.index + 1 >= count) return cursor
    return { ...cursor, index: cursor.index + 1 }
  }
  if (direction === 'up') {
    if (row === 0) return cursor
    return { ...cursor, index: cursor.index - columns }
  }
  const below = cursor.index + columns
  if (below < count) return { ...cursor, index: below }
  if (row === lastRow && layout.rows.length > 0) {
    return { zone: 'row', index: 0, row: 0, col: 0 }
  }
  return cursor
}

export function moveCursor(
  cursor: Cursor,
  direction: Direction,
  layout: Layout,
): Cursor {
  if (cursor.zone === 'dialog') {
    if (direction === 'left' || direction === 'right') {
      return {
        ...cursor,
        index: moveFocus(cursor.index, layout.dialog, direction),
      }
    }
    return cursor
  }

  if (cursor.zone === 'menu') {
    if (direction === 'up') {
      return { ...cursor, index: clamp(cursor.index - 1, layout.menu) }
    }
    if (direction === 'down') {
      return { ...cursor, index: clamp(cursor.index + 1, layout.menu) }
    }
    if (direction === 'right') return enterContent(layout)
    return cursor
  }

  if (cursor.zone === 'hero') {
    if (direction === 'left') {
      if (cursor.index <= 0) return menuCursor(layout)
      return { ...cursor, index: cursor.index - 1 }
    }
    if (direction === 'right') {
      return { ...cursor, index: clamp(cursor.index + 1, layout.hero) }
    }
    if (direction === 'down' && layout.rows.length > 0) {
      return { zone: 'row', index: 0, row: 0, col: 0 }
    }
    return cursor
  }

  if (cursor.zone === 'row') {
    const length = rowLength(layout, cursor.row)
    if (direction === 'left') {
      if (cursor.col <= 0) return menuCursor(layout)
      return { ...cursor, col: cursor.col - 1 }
    }
    if (direction === 'right') {
      return { ...cursor, col: clamp(cursor.col + 1, length) }
    }
    if (direction === 'up') {
      if (cursor.row <= 0) {
        if (layout.hero > 0) return { zone: 'hero', index: 0, row: 0, col: 0 }
        if (layout.genres > 0) {
          return {
            zone: 'genre',
            index: clamp(layout.selectedGenre, layout.genres),
            row: 0,
            col: 0,
          }
        }
        return menuCursor(layout)
      }
      return {
        ...cursor,
        row: cursor.row - 1,
        col: clamp(cursor.col, rowLength(layout, cursor.row - 1)),
      }
    }
    if (cursor.row >= layout.rows.length - 1) return cursor
    return {
      ...cursor,
      row: cursor.row + 1,
      col: clamp(cursor.col, rowLength(layout, cursor.row + 1)),
    }
  }

  if (cursor.zone === 'genre') return moveGenre(cursor, direction, layout)

  if (cursor.zone === 'account') {
    if (direction === 'left') return menuCursor(layout)
    if (direction === 'up') {
      return { ...cursor, index: clamp(cursor.index - 1, layout.account) }
    }
    if (direction === 'down') {
      return { ...cursor, index: clamp(cursor.index + 1, layout.account) }
    }
  }

  return cursor
}
