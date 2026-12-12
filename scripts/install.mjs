import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { URLS, parsePlatformArg, requireCommand } from './sdk.mjs'

const platform = parsePlatformArg(process.argv[2])

function findOne(dir, extension) {
  let names
  try {
    names = readdirSync(dir).filter((name) => name.endsWith(extension))
  } catch {
    names = []
  }
  if (names.length !== 1) {
    console.error(
      `Expected one ${extension} file in ${dir} (found ${names.length}). Run package:${platform} first.`,
    )
    process.exit(1)
  }
  return path.join(dir, names[0])
}

if (platform === 'tizen') {
  requireCommand('tizen', [
    'Install Tizen Studio and the TV extensions, then put the tizen CLI on PATH.',
    URLS.tizenSdk,
  ])
  const device = process.env.TIZEN_DEVICE
  if (device === undefined || device.trim() === '') {
    console.error('TIZEN_DEVICE is not set.')
    console.error(
      'Point it at an already-running emulator or developer-mode TV (tizen install -t <name>).',
    )
    process.exit(1)
  }
  const wgt = findOne(path.resolve('dist/tizen'), '.wgt')
  const installed = spawnSync(
    'tizen',
    ['install', '-n', path.basename(wgt), '-t', device],
    {
      cwd: path.dirname(wgt),
      stdio: 'inherit',
    },
  )
  process.exit(installed.status ?? 1)
}

requireCommand('ares-install', ['Install the webOS TV CLI.', URLS.webosCli])
const device = process.env.WEBOS_DEVICE
if (device === undefined || device.trim() === '') {
  console.error('WEBOS_DEVICE is not set.')
  console.error(
    'Point it at an already-running emulator or developer-mode TV (ares-install -d <name>).',
  )
  process.exit(1)
}
const ipk = findOne(path.resolve('dist/webos'), '.ipk')
const installed = spawnSync('ares-install', ['-d', device, ipk], {
  stdio: 'inherit',
})
process.exit(installed.status ?? 1)
