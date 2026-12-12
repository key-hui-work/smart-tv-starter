import type { Platform } from './types'

interface WebOSApi {
  platformBack?: () => void
}

function readWebOS(): WebOSApi | undefined {
  return (globalThis as { webOS?: WebOSApi }).webOS
}

export const webos: Platform = {
  name: 'webOS',
  keys: {
    left: 37,
    up: 38,
    right: 39,
    down: 40,
    enter: 13,
    back: 461,
  },
  registerKeys() {},
  exit() {
    const api = readWebOS()
    if (api !== undefined && api.platformBack !== undefined) {
      api.platformBack()
    }
  },
}
