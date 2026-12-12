import type { Platform } from './types'

interface TizenApi {
  tvinputdevice?: { registerKey: (key: string) => void }
  application?: { getCurrentApplication: () => { exit: () => void } }
}

function readTizen(): TizenApi | undefined {
  return (globalThis as { tizen?: TizenApi }).tizen
}

export const tizen: Platform = {
  name: 'Tizen',
  keys: {
    left: 37,
    up: 38,
    right: 39,
    down: 40,
    enter: 13,
    back: 10009,
  },
  registerKeys() {
    const api = readTizen()
    if (api !== undefined && api.tvinputdevice !== undefined) {
      api.tvinputdevice.registerKey('Back')
    }
  },
  exit() {
    const api = readTizen()
    if (api !== undefined && api.application !== undefined) {
      api.application.getCurrentApplication().exit()
    }
  },
}
