import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

export const URLS = {
  tizenSdk:
    'https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html',
  tizenCert:
    'https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html',
  webosCli: 'https://webostv.developer.lge.com/develop/tools/cli-dev-guide',
}

export function commandExists(name) {
  const result = spawnSync('which', [name], { encoding: 'utf8' })
  return result.status === 0 && result.stdout.trim().length > 0
}

export function requireCommand(name, lines) {
  if (commandExists(name)) return
  console.error(`${name} CLI not found.`)
  for (const line of lines) console.error(line)
  process.exit(1)
}

export function readVersion() {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) {
    console.error('package.json version must be x.y.z')
    process.exit(1)
  }
  return pkg.version
}

export function walkFiles(dir, extension) {
  if (!existsSync(dir)) return []
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full, extension))
    else if (entry.name.endsWith(extension)) out.push(full)
  }
  return out
}

export function parsePlatformArg(arg) {
  if (arg === 'tizen' || arg === 'webos') return arg
  console.error('Expected platform: tizen or webos')
  process.exit(1)
}
