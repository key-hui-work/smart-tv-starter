import { describe, expect, it } from 'vitest'
import { moveFocus } from '../../src/shared/ui/focus'

describe('moveFocus', () => {
  it('moves right and wraps', () => {
    expect(moveFocus(0, 2, 'right')).toBe(1)
    expect(moveFocus(1, 2, 'right')).toBe(0)
  })

  it('moves left and wraps', () => {
    expect(moveFocus(0, 2, 'left')).toBe(1)
    expect(moveFocus(1, 2, 'left')).toBe(0)
  })

  it('treats up and down as the same one-dimensional list', () => {
    expect(moveFocus(0, 2, 'down')).toBe(1)
    expect(moveFocus(1, 2, 'up')).toBe(0)
  })

  it('stays put when there is nothing to focus', () => {
    expect(moveFocus(0, 0, 'right')).toBe(0)
  })
})
