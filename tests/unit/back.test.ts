import { describe, expect, it } from 'vitest'
import { reduceBack } from '../../src/shared/ui/back'

describe('reduceBack', () => {
  it('opens the exit confirmation from the stage', () => {
    expect(reduceBack('stage', 'back')).toEqual({
      state: 'confirm',
      shouldExit: false,
    })
  })

  it('dismisses the confirmation on Back', () => {
    expect(reduceBack('confirm', 'back')).toEqual({
      state: 'stage',
      shouldExit: false,
    })
  })

  it('dismisses the confirmation on Stay', () => {
    expect(reduceBack('confirm', 'stay')).toEqual({
      state: 'stage',
      shouldExit: false,
    })
  })

  it('exits only when Exit is confirmed', () => {
    expect(reduceBack('confirm', 'exit')).toEqual({
      state: 'confirm',
      shouldExit: true,
    })
  })
})
