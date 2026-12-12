export type BackMode = 'stage' | 'confirm'
export type BackEvent = 'back' | 'stay' | 'exit'

export interface BackResult {
  state: BackMode
  shouldExit: boolean
}

export function reduceBack(state: BackMode, event: BackEvent): BackResult {
  if (event === 'back') {
    if (state === 'stage') return { state: 'confirm', shouldExit: false }
    return { state: 'stage', shouldExit: false }
  }
  if (event === 'stay') return { state: 'stage', shouldExit: false }
  return { state, shouldExit: true }
}
