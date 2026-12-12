import type { Page } from '@playwright/test'
import type { RemoteKey } from '../../src/shared/platform/types'
import { tizen } from '../../src/shared/platform/tizen'
import { webos } from '../../src/shared/platform/webos'

const platforms = { tizen, webos }

export async function pressRemote(
  page: Page,
  key: RemoteKey,
  platform: keyof typeof platforms,
) {
  const keyCode = platforms[platform].keys[key]
  await page.evaluate((code) => {
    const event = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
    })
    Object.defineProperty(event, 'keyCode', { get: () => code })
    Object.defineProperty(event, 'which', { get: () => code })
    window.dispatchEvent(event)
  }, keyCode)
}
