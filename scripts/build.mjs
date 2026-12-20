import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const folders = ['brand', 'games', 'art', 'shots', 'email']
const types = { webp: 1, svg: 1, png: 1, jpg: 1, avif: 1, woff2: 1, ico: 1 }
const limit = 1024 * 1024
const problems = []
const files = {}

function walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name)
    const path = relative(root, full)
    if (statSync(full).isDirectory()) {
      walk(full)
      continue
    }
    if (name === 'SOURCES.md') continue
    const ext = name.split('.').pop()
    if (!/^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+)+$/.test(name)) problems.push(`${path}: names are lowercase words joined by dashes`)
    if (!types[ext]) problems.push(`${path}: .${ext} files are not served`)
    const data = readFileSync(full)
    if (data.length > limit) problems.push(`${path}: ${(data.length / 1024).toFixed(0)} KiB is over the 1 MiB limit`)
    if (ext === 'svg' && /<script|on\w+=|javascript:/i.test(data.toString())) problems.push(`${path}: SVGs can't contain scripts`)
    files[path] = { size: data.length, sha256: createHash('sha256').update(data).digest('hex').slice(0, 16) }
  }
}

for (const f of folders) walk(join(root, f))

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
const manifest = JSON.stringify({ files }, null, 2) + '\n'
if (process.argv.includes('--write')) writeFileSync(join(root, 'manifest.json'), manifest)
else if (readFileSync(join(root, 'manifest.json'), 'utf8') !== manifest) {
  console.error('manifest.json is out of date: run node scripts/build.mjs --write')
  process.exit(1)
}
const total = Object.values(files).reduce((n, f) => n + f.size, 0)
console.log(`${Object.keys(files).length} files ok, ${(total / 1024 / 1024).toFixed(1)} MiB`)
