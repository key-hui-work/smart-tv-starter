import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { readVersion, walkFiles } from './sdk.mjs'

const requested = process.argv[2]
const platforms =
  requested === undefined
    ? ['tizen', 'webos']
    : requested === 'tizen' || requested === 'webos'
      ? [requested]
      : null
if (platforms === null) {
  console.error('Expected platform: tizen or webos')
  process.exit(1)
}

const failures = []
const version = readVersion()

function fail(message) {
  failures.push(message)
}

function attr(source, name) {
  const match = source.match(new RegExp(`\\b${name}="([^"]*)"`))
  return match === null ? undefined : match[1]
}

function pngSize(file) {
  const buf = readFileSync(file)
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  if (
    buf.length < 24 ||
    !buf.subarray(0, 8).equals(signature) ||
    buf.subarray(12, 16).toString('ascii') !== 'IHDR'
  ) {
    fail(`${file} is not a PNG`)
    return { width: 0, height: 0 }
  }
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

function expectSize(file, width, height) {
  const size = pngSize(file)
  if (size.width !== width || size.height !== height) {
    fail(`${file} is ${size.width}x${size.height}, expected ${width}x${height}`)
  }
}

function bundledJs(platform) {
  return walkFiles(path.resolve(`dist/${platform}`), '.js')
    .filter(
      (file) =>
        path.basename(file) !== 'webOSTV.js' &&
        path.basename(file) !== 'polyfills.js',
    )
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n')
}

function checkHtml(platform, html) {
  if (/(?:src|href)="\//.test(html))
    fail(`${platform} index.html has an absolute asset path`)
  if (!html.includes('src="./polyfills.js"'))
    fail(`${platform} index.html does not load ./polyfills.js`)
  if (!html.includes('./assets/'))
    fail(`${platform} index.html does not reference ./assets/`)
  if (platform === 'webos') {
    if (!html.includes('<script src="./webOSTV.js"></script>')) {
      fail('webOS index.html does not load webOSTV.js as a classic script')
    }
  } else if (html.includes('webOSTV')) {
    fail('Tizen index.html references webOSTV.js')
  }
}

if (platforms.includes('tizen')) {
  const xml = readFileSync('dist/tizen/config.xml', 'utf8')
  const application = xml.match(/<tizen:application\b([^>]*)\/?>/)
  const body = application === null ? '' : application[1]
  const packageId = attr(body, 'package')
  const appId = attr(body, 'id')
  const required = attr(body, 'required_version')
  if (packageId !== 'stvstarter' || packageId.length !== 10)
    fail(`Tizen package id is "${packageId ?? ''}"`)
  if (appId !== 'stvstarter.Starter')
    fail(`Tizen application id is "${appId ?? ''}"`)
  if (required !== '5.5') fail(`Tizen required_version is "${required ?? ''}"`)
  const widget = xml.match(/<widget\b([^>]*)>/)
  const widgetVersion = widget === null ? undefined : attr(widget[1], 'version')
  if (widgetVersion !== version)
    fail(`Tizen widget version is "${widgetVersion ?? ''}"`)
  if (
    !xml.includes('<content src="index.html"/>') &&
    !xml.includes('<content src="index.html"')
  ) {
    fail('Tizen content src is not index.html')
  }
  if (!xml.includes('name="http://tizen.org/privilege/tv.inputdevice"')) {
    fail('Tizen tv.inputdevice privilege is missing')
  }
  expectSize('dist/tizen/icon.png', 117, 117)
  checkHtml('tizen', readFileSync('dist/tizen/index.html', 'utf8'))
  const js = bundledJs('tizen')
  if (js.includes('webOS')) fail('dist/tizen bundle contains webOS')
  if (!js.includes('10009'))
    fail('dist/tizen bundle is missing the Tizen Back key')
  if (!js.includes('registerKey'))
    fail('dist/tizen bundle is missing registerKey')
}

if (platforms.includes('webos')) {
  const info = JSON.parse(readFileSync('dist/webos/appinfo.json', 'utf8'))
  if (info.id !== 'com.smarttv.starter') fail(`webOS id is "${info.id}"`)
  if (info.version !== version)
    fail('webOS version does not match package.json')
  if (info.main !== 'index.html') fail('webOS main is not index.html')
  if (info.disableBackHistoryAPI !== true)
    fail('disableBackHistoryAPI is not true')
  if (info.icon !== 'icon.png' || info.largeIcon !== 'largeIcon.png')
    fail('webOS icon names are wrong')
  expectSize('dist/webos/icon.png', 80, 80)
  expectSize('dist/webos/largeIcon.png', 130, 130)
  const source = Object.fromEntries(
    readFileSync('platforms/webos/webOSTV.SOURCE', 'utf8')
      .split('\n')
      .filter((line) => line.includes(':'))
      .map((line) => {
        const index = line.indexOf(':')
        return [line.slice(0, index).trim(), line.slice(index + 1).trim()]
      }),
  )
  const library = readFileSync('dist/webos/webOSTV.js')
  const hash = createHash('sha256').update(library).digest('hex')
  if (hash !== source.sha256)
    fail('webOSTV.js sha256 does not match webOSTV.SOURCE')
  if (!library.toString('utf8').includes(source.version))
    fail('webOSTV.js does not contain the recorded version')
  checkHtml('webos', readFileSync('dist/webos/index.html', 'utf8'))
  const js = bundledJs('webos')
  if (js.includes('tizen.')) fail('dist/webos bundle contains tizen.')
  if (!js.includes('461'))
    fail('dist/webos bundle is missing the webOS Back key')
}

if (failures.length > 0) {
  console.error('Manifest check failed:')
  for (const failure of failures) console.error(`- ${failure}`)
  process.exit(1)
}

console.log(`Manifest check passed (${platforms.join(', ')})`)
