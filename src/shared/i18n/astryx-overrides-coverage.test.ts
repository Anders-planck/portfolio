import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

import { expect, test } from 'vitest'

import deCatalog from '../../../node_modules/@astryxdesign/core/locales/de-DE.json'
import en from '../../../node_modules/@astryxdesign/core/locales/en.json'
import frCatalog from '../../../node_modules/@astryxdesign/core/locales/fr-FR.json'
import itCatalog from '../../../node_modules/@astryxdesign/core/locales/it-IT.json'
import { ASTRYX_FRENCH_OVERRIDES } from './astryx-french-overrides'
import { ASTRYX_GERMAN_OVERRIDES } from './astryx-german-overrides'
import { ASTRYX_ITALIAN_OVERRIDES } from './astryx-italian-overrides'

const CORE = 'node_modules/@astryxdesign/core/src'

const isFile = (file: string) => existsSync(file) && statSync(file).isFile()

const toSourceFile = (base: string) =>
  ['.ts', '.tsx', '/index.ts', '/index.tsx', '']
    .map((end) => `${base}${end}`)
    .find((file) => isFile(file))

const listCode = (folder: string) =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.'))
    .map((file) => path.join(folder, file))

/** The modules a file loads, at once or lazily (`import('./sheet')`). */
function toImports(file: string, code: string) {
  const relative = [
    ...code.matchAll(/(?:\bfrom\s+|\bimport\(\s*)'(\.[^']+)'/g),
  ].map(([, target = '']) => path.join(path.dirname(file), target))
  const astryx = [
    ...code.matchAll(
      /(?:\bfrom\s+|\bimport\(\s*)'@astryxdesign\/core\/([\w/]+)'/g,
    ),
  ].map(([, target = '']) => path.join(CORE, target))
  return [...relative, ...astryx].flatMap((base) => toSourceFile(base) ?? [])
}

/**
 * Every message key the Astryx components reachable from `entries` ask
 * for: what those pages can draw.
 */
function collectMessageKeys(entries: readonly string[]) {
  const queue = [...entries]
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
    if (file.startsWith(CORE)) {
      for (const [, key = ''] of code.matchAll(/['"`](@astryx\.\w+\.\w+)/g)) {
        keys.add(key)
      }
    }
    queue.push(
      ...toImports(file, code).filter((found) => !found.includes('.test.')),
    )
  }
  return [...keys].filter((key) => key in en)
}

test('every Astryx message the app can show has an Italian translation', () => {
  const keys = collectMessageKeys(listCode('src'))

  expect(keys).toContain('@astryx.numberInput.invalidNumber')
  // A lazy import: the Tokenizer's touch sheet.
  expect(keys).toContain('@astryx.tokenizer.discardChangesTitle')
  expect(
    keys.filter(
      (key) => !(key in itCatalog) && !(key in ASTRYX_ITALIAN_OVERRIDES),
    ),
  ).toEqual([])
})

const SITE_ENTRIES = [
  'src/routes/__root.tsx',
  ...listCode('src/routes/{-$locale}'),
]

// Italian covers the public pages too: the CMS and the site share its table.
test.each([
  ['French', frCatalog, ASTRYX_FRENCH_OVERRIDES],
  ['German', deCatalog, ASTRYX_GERMAN_OVERRIDES],
] as const)(
  'every Astryx message a public page can show has a %s translation',
  (_language, catalog, overrides) => {
    const keys = collectMessageKeys(SITE_ENTRIES)

    expect(keys).toContain('@astryx.codeBlock.copyFailed')
    expect(
      keys.filter((key) => !(key in catalog) && !(key in overrides)),
    ).toEqual([])
  },
)
