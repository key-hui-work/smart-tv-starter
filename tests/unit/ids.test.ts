import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('package ids', () => {
  it('keeps the Tizen package id at exactly 10 characters', () => {
    const xml = readFileSync('platforms/tizen/config.xml', 'utf8')
    const match = xml.match(/<tizen:application\b([^>]*)\/?>/)
    expect(match).not.toBeNull()
    const body = match?.[1] ?? ''
    const packageId = body.match(/\bpackage="([^"]*)"/)?.[1]
    const appId = body.match(/\bid="([^"]*)"/)?.[1]
    expect(packageId).toBe('stvstarter')
    expect(packageId).toHaveLength(10)
    expect(appId).toBe('stvstarter.Starter')
    expect(xml).toContain('required_version="5.5"')
    expect(xml).toContain('http://tizen.org/privilege/tv.inputdevice')
  })

  it('requires an x.y.z version and a webOS id that can be injected', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as {
      version: string
    }
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/)
    const info = JSON.parse(
      readFileSync('platforms/webos/appinfo.json', 'utf8'),
    ) as {
      id: string
      version: string
      disableBackHistoryAPI: boolean
    }
    expect(info.id).toBe('com.smarttv.starter')
    expect(info.version).toBe('@VERSION@')
    expect(info.disableBackHistoryAPI).toBe(true)
    expect(readFileSync('platforms/tizen/config.xml', 'utf8')).toContain(
      'version="@VERSION@"',
    )
  })
})
