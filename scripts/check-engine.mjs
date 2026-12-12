import { parse } from 'acorn'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { walkFiles } from './sdk.mjs'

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

const bannedCss = [
  [/:focus-visible/, ':focus-visible'],
  [/aspect-ratio\s*:/, 'aspect-ratio'],
  [/:is\s*\(/, ':is('],
  [/:where\s*\(/, ':where('],
  [/clamp\s*\(/, 'clamp('],
  [/(^|[^a-zA-Z-])inset\s*:/, 'inset'],
  [/\d(?:dvh|svh|lvh)\b/, 'dynamic viewport unit'],
  [/(^|[^a-zA-Z-])gap\s*:/, 'gap'],
  [/column-gap\s*:/, 'column-gap'],
  [/row-gap\s*:/, 'row-gap'],
]

function walk(node, visit) {
  if (node === null || typeof node !== 'object') return
  if (typeof node.type === 'string') visit(node)
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const item of value) walk(item, visit)
    } else if (
      value !== null &&
      typeof value === 'object' &&
      typeof value.type === 'string'
    ) {
      walk(value, visit)
    }
  }
}

function checkJs(file) {
  const code = readFileSync(file, 'utf8')
  let ast
  try {
    ast = parse(code, {
      ecmaVersion: 2022,
      sourceType: 'module',
      locations: true,
      allowHashBang: true,
    })
  } catch (error) {
    failures.push(
      `${file}: ${error instanceof Error ? error.message : String(error)}`,
    )
    return
  }
  const seen = new Set()
  walk(ast, (node) => {
    let reason = ''
    if (node.type === 'ChainExpression') reason = 'optional chaining'
    else if (node.type === 'LogicalExpression' && node.operator === '??')
      reason = 'nullish coalescing'
    else if (
      node.type === 'AssignmentExpression' &&
      (node.operator === '??=' ||
        node.operator === '||=' ||
        node.operator === '&&=')
    ) {
      reason = 'logical assignment'
    } else if (
      node.type === 'PrivateIdentifier' ||
      node.type === 'StaticBlock' ||
      node.type === 'PropertyDefinition' ||
      node.type === 'ImportAttribute'
    ) {
      reason = node.type
    } else if (
      node.type === 'Literal' &&
      typeof node.raw === 'string' &&
      /\d_\d/.test(node.raw)
    ) {
      reason = 'numeric separator'
    }
    if (reason === '') return
    const key = `${node.start}:${reason}`
    if (seen.has(key)) return
    seen.add(key)
    failures.push(`${file}:${node.loc?.start?.line ?? 0} ${reason}`)
  })
}

function checkCss(file) {
  const css = readFileSync(file, 'utf8')
  for (const [pattern, label] of bannedCss) {
    if (pattern.test(css)) failures.push(`${file}: banned CSS ${label}`)
  }
}

let scanned = 0
for (const platform of platforms) {
  const dir = path.resolve(`dist/${platform}`)
  const jsFiles = walkFiles(dir, '.js')
  const cssFiles = walkFiles(dir, '.css')
  if (jsFiles.length === 0) failures.push(`dist/${platform} has no JS bundle`)
  for (const file of jsFiles) checkJs(file)
  for (const file of cssFiles) checkCss(file)
  scanned += jsFiles.length + cssFiles.length
}

if (failures.length > 0) {
  console.error('Engine scan failed:')
  for (const failure of failures) console.error(`- ${failure}`)
  process.exit(1)
}

console.log(`Engine scan passed (${scanned} files, ${platforms.join(', ')})`)
