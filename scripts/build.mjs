import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parsePlatformArg, readVersion } from './sdk.mjs'

const platform = parsePlatformArg(process.argv[2])
const version = readVersion()
const viteBin = path.resolve('node_modules/vite/bin/vite.js')
const built = spawnSync(process.execPath, [viteBin, 'build'], {
  stdio: 'inherit',
  env: { ...process.env, TV_PLATFORM: platform },
})
if (built.status !== 0) process.exit(built.status ?? 1)

const outDir = path.resolve(`dist/${platform}`)
mkdirSync(outDir, { recursive: true })

if (platform === 'tizen') {
  const xml = readFileSync('platforms/tizen/config.xml', 'utf8').replaceAll(
    '@VERSION@',
    version,
  )
  if (xml.includes('@VERSION@')) {
    console.error('Tizen config.xml is missing the @VERSION@ token')
    process.exit(1)
  }
  writeFileSync(path.join(outDir, 'config.xml'), xml)
  copyFileSync('platforms/tizen/icon.png', path.join(outDir, 'icon.png'))
} else {
  const json = readFileSync('platforms/webos/appinfo.json', 'utf8').replaceAll(
    '@VERSION@',
    version,
  )
  if (json.includes('@VERSION@')) {
    console.error('appinfo.json is missing the @VERSION@ token')
    process.exit(1)
  }
  writeFileSync(path.join(outDir, 'appinfo.json'), json)
  copyFileSync('platforms/webos/icon.png', path.join(outDir, 'icon.png'))
  copyFileSync(
    'platforms/webos/largeIcon.png',
    path.join(outDir, 'largeIcon.png'),
  )
  copyFileSync('platforms/webos/webOSTV.js', path.join(outDir, 'webOSTV.js'))
  copyFileSync(
    'platforms/webos/webOSTV.LICENSE',
    path.join(outDir, 'webOSTV.LICENSE'),
  )
}

for (const script of [
  'scripts/check-engine.mjs',
  'scripts/check-manifests.mjs',
]) {
  const checked = spawnSync(process.execPath, [script, platform], {
    stdio: 'inherit',
  })
  if (checked.status !== 0) process.exit(checked.status ?? 1)
}
