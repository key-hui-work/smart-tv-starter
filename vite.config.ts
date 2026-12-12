import react from '@vitejs/plugin-react'
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { createLogger, defineConfig, type Connect, type Plugin } from 'vite'

const platform = process.env.TV_PLATFORM
if (platform !== 'tizen' && platform !== 'webos') {
  throw new Error('Set TV_PLATFORM to tizen or webos')
}

const root = path.resolve(`src/apps/${platform}`)
const outDir = path.resolve(`dist/${platform}`)
const polyfillPath = path.resolve('src/polyfills.js')
const webOsLibraryPath = path.resolve('platforms/webos/webOSTV.js')

function tvAssets(): Plugin {
  const serve: Connect.NextHandleFunction = (request, response, next) => {
    const url = request.url?.split('?')[0]
    if (url === '/polyfills.js') {
      response.setHeader('Content-Type', 'text/javascript')
      response.end(readFileSync(polyfillPath))
      return
    }
    if (platform === 'webos' && url === '/webOSTV.js') {
      response.setHeader('Content-Type', 'text/javascript')
      response.end(readFileSync(webOsLibraryPath))
      return
    }
    next()
  }

  return {
    name: 'tv-assets',
    configureServer(server) {
      server.middlewares.use(serve)
    },
    configurePreviewServer(server) {
      server.middlewares.use(serve)
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const scripts: string[] = []
        const without = html.replace(
          /<script src="\.\/(?:polyfills|webOSTV)\.js"><\/script>\s*/g,
          (match) => {
            scripts.push(match.trim())
            return ''
          },
        )
        const hoisted =
          scripts.length === 0
            ? without
            : without.replace('<head>', `<head>\n    ${scripts.join('\n    ')}`)
        return hoisted.replaceAll(' crossorigin', '')
      },
    },
    closeBundle() {
      mkdirSync(outDir, { recursive: true })
      copyFileSync(polyfillPath, path.join(outDir, 'polyfills.js'))
    },
  }
}

const logger = createLogger()
const warn = logger.warn.bind(logger)
logger.warn = (message, options) => {
  if (
    typeof message === 'string' &&
    /cannot be transpiled|not supported by the target/i.test(message)
  ) {
    throw new Error(message)
  }
  warn(message, options)
}

export default defineConfig({
  customLogger: logger,
  root,
  base: './',
  publicDir: false,
  plugins: [react(), tvAssets()],
  build: {
    outDir,
    emptyOutDir: true,
    target: 'chrome68',
    cssTarget: 'chrome68',
    sourcemap: false,
    modulePreload: { polyfill: false },
  },
  server: {
    host: '127.0.0.1',
    port: platform === 'tizen' ? 5173 : 5174,
    strictPort: true,
    fs: { allow: [path.resolve('.')] },
  },
})
