import { afterEach, describe, expect, it } from 'vitest'
import { tizen } from '../../src/shared/platform/tizen'
import { webos } from '../../src/shared/platform/webos'

interface TizenStub {
  tizen?: {
    tvinputdevice?: { registerKey: (key: string) => void }
    application?: { getCurrentApplication: () => { exit: () => void } }
  }
}

interface WebOSStub {
  webOS?: { platformBack?: () => void }
}

afterEach(() => {
  delete (globalThis as TizenStub).tizen
  delete (globalThis as WebOSStub).webOS
})

describe('platform key maps', () => {
  it('shares arrow and enter codes and differs on Back', () => {
    expect(tizen.keys).toMatchObject({
      left: 37,
      up: 38,
      right: 39,
      down: 40,
      enter: 13,
      back: 10009,
    })
    expect(webos.keys).toMatchObject({
      left: 37,
      up: 38,
      right: 39,
      down: 40,
      enter: 13,
      back: 461,
    })
    expect(tizen.name).toBe('Tizen')
    expect(webos.name).toBe('webOS')
  })

  it('no-ops Tizen calls when the TV global is missing', () => {
    expect(() => tizen.registerKeys()).not.toThrow()
    expect(() => tizen.exit()).not.toThrow()
  })

  it('registers Back and exits through the Tizen global', () => {
    const calls: string[] = []
    ;(globalThis as TizenStub).tizen = {
      tvinputdevice: { registerKey: (key) => calls.push(`register:${key}`) },
      application: {
        getCurrentApplication: () => ({ exit: () => calls.push('exit') }),
      },
    }
    tizen.registerKeys()
    tizen.exit()
    expect(calls).toEqual(['register:Back', 'exit'])
  })

  it('no-ops webOS exit when the TV global is missing', () => {
    expect(() => webos.registerKeys()).not.toThrow()
    expect(() => webos.exit()).not.toThrow()
  })

  it('exits through webOS.platformBack', () => {
    const calls: string[] = []
    ;(globalThis as WebOSStub).webOS = {
      platformBack: () => calls.push('exit'),
    }
    webos.exit()
    expect(calls).toEqual(['exit'])
  })
})
