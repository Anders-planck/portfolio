import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

import { expect, test } from 'vitest'

import en from '../../../node_modules/@astryxdesign/core/locales/en.json'
import itCatalog from '../../../node_modules/@astryxdesign/core/locales/it-IT.json'
import { ASTRYX_ITALIAN_OVERRIDES } from './astryx-italian-overrides'

const CORE = 'node_modules/@astryxdesign/core/src'

const isFile = (file: string) => existsSync(file) && statSync(file).isFile()

const toSourceFile = (base: string) =>
  ['.ts', '.tsx', '/index.ts', '/index.tsx', '']
    .map((end) => `${base}${end}`)
    .find((file) => isFile(file))

/** The Astryx modules the app imports: what the CMS can draw. */
const toEntries = () =>
  readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.'))
    .flatMap((file) => [
      ...readFileSync(path.join('src', file), 'utf8').matchAll(
        /from '@astryxdesign\/core\/([\w/]+)'/g,
      ),
    ])
    .flatMap((match) => toSourceFile(path.join(CORE, match[1] ?? '')) ?? [])

/** Every message key those modules, and the ones they import, ask for. */
function collectMessageKeys() {
  const queue = toEntries()
  const seen = new Set<string>()
  const keys = new Set<string>()
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    // `i18n` holds the English catalog itself, not a use of it.
    if (seen.has(file) || file.startsWith(`${CORE}/i18n/`)) {
      continue
    }
    seen.add(file)
    const code = readFileSync(file, 'utf8')
      .replaceAll(/\/\*[\s\S]*?\*\//g, '')
      .replaceAll(/^\s*\/\/.*$/gm, '')
    for (const [, key = ''] of code.matchAll(/'(@astryx\.\w+\.\w+)'/g)) {
      keys.add(key)
    }
    for (const [, target = ''] of code.matchAll(
      /^(?:import|export)\s+(?!type\s)[^'"]*?from\s+'(\.[^']+)'/gm,
    )) {
      queue.push(
        ...[toSourceFile(path.join(path.dirname(file), target))].flatMap(
          (found) => found ?? [],
        ),
      )
    }
  }
  return [...keys].filter((key) => key in en)
}

test('every Astryx message the CMS can show has an Italian', () => {
  const keys = collectMessageKeys()

  expect(keys).toContain('@astryx.numberInput.invalidNumber')
  expect(
    keys.filter(
      (key) => !(key in itCatalog) && !(key in ASTRYX_ITALIAN_OVERRIDES),
    ),
  ).toEqual([])
})
