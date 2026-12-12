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

test('home focus, Back, and exit', async ({ page }, testInfo) => {
  const platform = testInfo.project.name === 'webos' ? 'webos' : 'tizen'
  const calls = () =>
    page.evaluate(() => (window as unknown as { __calls: string[][] }).__calls)

  await expect(page.locator('[data-hero-title]')).toHaveText('Night Ferry')
  await expect(page.locator('[data-platform-name]')).toHaveText(
    platform === 'tizen' ? 'Tizen' : 'webOS',
  )
  await expect(page.locator('[data-control="menu-home"]')).toHaveAttribute(
    'data-focused',
    'true',
  )

  await pressRemote(page, 'right', platform)
  await expect(page.locator('[data-control="hero-play"]')).toHaveAttribute(
    'data-focused',
    'true',
  )
  await pressRemote(page, 'right', platform)
  await expect(page.locator('[data-control="hero-info"]')).toHaveAttribute(
    'data-focused',
    'true',
  )

  if (platform === 'webos') {
    await page.locator('[data-control="menu-home"]').hover()
    await expect(page.locator('[data-control="menu-home"]')).toHaveAttribute(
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

test('details, genres, and account', async ({ page }, testInfo) => {
  const platform = testInfo.project.name === 'webos' ? 'webos' : 'tizen'
  await expect(page.locator('[data-hero-title]')).toBeVisible()

  await pressRemote(page, 'right', platform)
  await pressRemote(page, 'right', platform)
  await pressRemote(page, 'enter', platform)
  await expect(page.locator('[data-page="details"]')).toBeVisible()
  await expect(page.locator('[data-hero-title]')).toHaveText('Night Ferry')
  await expect(page.locator('[data-row="similar"]')).toBeVisible()

  await pressRemote(page, 'back', platform)
  await expect(page.locator('[data-page="home"]')).toBeVisible()

  await pressRemote(page, 'down', platform)
  await pressRemote(page, 'enter', platform)
  await expect(page.locator('[data-page="genres"]')).toBeVisible()
  await expect(page.locator('[data-control="genre-Action"]')).toHaveAttribute(
    'data-focused',
    'true',
  )
  await pressRemote(page, 'enter', platform)
  await expect(page.locator('[data-row="genre-row"]')).toBeVisible()

  await pressRemote(page, 'back', platform)
  await pressRemote(page, 'back', platform)
  await expect(page.locator('[data-page="home"]')).toBeVisible()

  await pressRemote(page, 'down', platform)
  await pressRemote(page, 'down', platform)
  await pressRemote(page, 'enter', platform)
  await expect(page.locator('[data-page="account"]')).toBeVisible()
  await expect(page.locator('[data-account-name]')).toHaveText('Alex Kim')
})

test('click opens details and plays the sample clip', async ({ page }) => {
  await expect(page.locator('[data-hero-title]')).toBeVisible()
  await page
    .locator('[data-row="trending"] [data-control="card-glass-harbor"]')
    .click()
  await expect(page.locator('[data-page="details"]')).toBeVisible()
  await expect(page.locator('[data-hero-title]')).toHaveText('Glass Harbor')
  await expect(page.locator('[data-director]')).toHaveText('Studio North')
  await expect(page.locator('[data-row="episodes"]')).toBeVisible()
  await page.locator('[data-control="details-play"]').click()
  await expect(page.locator('[data-page="player"] video')).toHaveAttribute(
    'src',
    /flower\.mp4/,
  )
  await page.locator('[data-control="player-close"]').click()
  await expect(page.locator('[data-page="details"]')).toBeVisible()
})
