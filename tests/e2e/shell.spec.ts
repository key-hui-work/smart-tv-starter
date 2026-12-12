import { expect, test } from '@playwright/test'
import { pressRemote } from './remote'

function installTizenStub() {
  const calls: string[][] = []
  ;(window as unknown as { __calls: string[][] }).__calls = calls
  ;(window as unknown as { tizen: unknown }).tizen = {
    tvinputdevice: {
      registerKey(name: string) {
        calls.push(['registerKey', name])
      },
    },
    application: {
      getCurrentApplication() {
        return {
          exit() {
            calls.push(['exit'])
          },
        }
      },
    },
  }
}

function installWebOsStub() {
  const calls: string[][] = []
  ;(window as unknown as { __calls: string[][] }).__calls = calls
  ;(window as unknown as { PalmSystem: unknown }).PalmSystem = {
    platformBack() {
      calls.push(['exit'])
    },
  }
}

test.beforeEach(async ({ page }, testInfo) => {
  await page.addInitScript(
    testInfo.project.name === 'tizen' ? installTizenStub : installWebOsStub,
  )
  await page.goto('/')
})

test('shell focus, Back, and exit', async ({ page }, testInfo) => {
  const platform = testInfo.project.name === 'webos' ? 'webos' : 'tizen'
  const calls = () =>
    page.evaluate(() => (window as unknown as { __calls: string[][] }).__calls)

  await expect(page.locator('[data-platform-name]')).toHaveText(
    platform === 'tizen' ? 'Tizen' : 'webOS',
  )
  await expect(page.locator('[data-control="primary"]')).toHaveAttribute(
    'data-focused',
    'true',
  )

  await pressRemote(page, 'right', platform)
  await expect(page.locator('[data-control="secondary"]')).toHaveAttribute(
    'data-focused',
    'true',
  )

  if (platform === 'webos') {
    await page.locator('[data-control="primary"]').hover()
    await expect(page.locator('[data-control="primary"]')).toHaveAttribute(
      'data-focused',
      'true',
    )
  }

  if (platform === 'tizen') {
    expect(await calls()).toEqual(
      expect.arrayContaining([['registerKey', 'Back']]),
    )
  } else {
    expect((await calls()).map((call) => call[0])).not.toContain('registerKey')
  }

  await pressRemote(page, 'back', platform)
  await expect(
    page.getByRole('dialog', { name: 'Exit confirmation' }),
  ).toBeVisible()
  await expect(page.locator('[data-control="stay"]')).toHaveAttribute(
    'data-focused',
    'true',
  )

  await pressRemote(page, 'right', platform)
  await expect(page.locator('[data-control="exit"]')).toHaveAttribute(
    'data-focused',
    'true',
  )
  await pressRemote(page, 'enter', platform)
  expect(await calls()).toEqual(expect.arrayContaining([['exit']]))
})
