import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { URLS, parsePlatformArg, requireCommand } from './sdk.mjs'

const platform = parsePlatformArg(process.argv[2])

if (platform === 'tizen') {
  requireCommand('tizen', [
    'Install Tizen Studio and the TV extensions, then put the tizen CLI on PATH.',
    URLS.tizenSdk,
  ])
  const profile = process.env.TIZEN_SECURITY_PROFILE
  if (profile === undefined || profile.trim() === '') {
    console.error('TIZEN_SECURITY_PROFILE is not set.')
    console.error(
      'Create a Samsung certificate profile, then set TIZEN_SECURITY_PROFILE to its name.',
    )
    console.error(URLS.tizenCert)
    process.exit(1)
  }
  const listed = spawnSync('tizen', ['security-profiles', 'list'], {
    encoding: 'utf8',
  })
  const listing = `${listed.stdout ?? ''}\n${listed.stderr ?? ''}`
  if (listed.status !== 0 || !listing.includes(profile)) {
    console.error(`Tizen security profile "${profile}" was not found.`)
    console.error(
      'Create a Samsung certificate profile, then set TIZEN_SECURITY_PROFILE to its name.',
    )
    console.error(URLS.tizenCert)
    if (listing.trim() !== '') console.error(listing.trim())
    process.exit(1)
  }
  const packaged = spawnSync(
    'tizen',
    ['package', '-t', 'wgt', '-s', profile, '--', path.resolve('dist/tizen')],
    {
      stdio: 'inherit',
    },
  )
  process.exit(packaged.status ?? 1)
}

requireCommand('ares-package', ['Install the webOS TV CLI.', URLS.webosCli])
const packaged = spawnSync(
  'ares-package',
  ['-o', path.resolve('dist/webos'), path.resolve('dist/webos')],
  {
    stdio: 'inherit',
  },
)
process.exit(packaged.status ?? 1)
