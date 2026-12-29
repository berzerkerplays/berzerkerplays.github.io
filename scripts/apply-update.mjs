#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const jiti = createJiti(import.meta.url)
const { applyTrackerUpdate, formatDiff, mergeUpdates, validateUpdate } = await jiti.import('../src/lib/applyUpdate.ts')

function usage() {
  console.error('Usage: node scripts/apply-update.mjs <updates/file.json> [more.json ...] [--tracker public/data/tracker.json] [--dry-run]')
  process.exit(1)
}

const args = process.argv.slice(2)
if (!args.length || args.includes('--help')) usage()

const trackerFlag = args.indexOf('--tracker')
const trackerPath = resolve(trackerFlag >= 0 ? args[trackerFlag + 1] : join(root, 'public/data/tracker.json'))
const updatePaths = args
  .filter((arg, index) => !arg.startsWith('--') && !(trackerFlag >= 0 && index === trackerFlag + 1))
  .map((arg) => resolve(arg))
const dryRun = args.includes('--dry-run')

if (!updatePaths.length) usage()

const updates = updatePaths.map((path) => {
  const update = JSON.parse(readFileSync(path, 'utf8'))
  if (Array.isArray(update.reads)) {
    return mergeUpdates(update.reads)
  }
  return update
})
const update = mergeUpdates(updates)
validateUpdate(update)
const tracker = JSON.parse(readFileSync(trackerPath, 'utf8'))
const { data, diff } = applyTrackerUpdate(tracker, update)

console.log(`Applying ${updatePaths.join(', ')}`)
console.log(formatDiff(diff))

const unmatched = diff.filter((row) => row.action === 'unmatched')
if (unmatched.length) {
  console.error(`\n${unmatched.length} unmatched row(s). Fix the JSON or add pilotId / roster name.`)
}

if (!dryRun) {
  writeFileSync(trackerPath, `${JSON.stringify(data, null, 2)}\n`)
  console.log(`\nWrote ${trackerPath}`)
} else {
  console.log('\nDry run: tracker.json was not written.')
}

if (unmatched.length) process.exitCode = 2
