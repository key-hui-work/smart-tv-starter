import { spawn } from 'node:child_process'
import path from 'node:path'
import { parsePlatformArg } from './sdk.mjs'

const platform = parsePlatformArg(process.argv[2])
const viteBin = path.resolve('node_modules/vite/bin/vite.js')
const child = spawn(process.execPath, [viteBin], {
  stdio: 'inherit',
  env: { ...process.env, TV_PLATFORM: platform },
})

child.on('exit', (code) => {
  process.exit(code ?? 1)
})
