import { gzipSync } from 'node:zlib'

import { expect, type Page, test } from '@playwright/test'

// Every script the Home asks for, gzip -9 file by file: 407.3 KB measured
// after the demo, the reference screens, zod and the CMS copy left the
// initial chunk (e2e build), plus 5%. A guard against regressions, not the
// 200 KB goal.
const HOME_SCRIPTS_GZIP_BUDGET_BYTES = 427_700

/** The body of every script the Home asks for, until the network is idle. */
async function readHomeScripts(page: Page, path = '/') {
  const bodies: Promise<string>[] = []
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') {
      bodies.push(response.text())
    }
  })
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  return Promise.all(bodies)
}

test('the Home downloads none of the engine demo and of the reference screens', async ({
  page,
}) => {
  const scripts = await readHomeScripts(page)

  // One sentence of each page's copy, written nowhere else.
  for (const sentence of [
    'Ogni capitolo ha un indirizzo',
    'Righe, pannello e conferma, con i testi delle tavole.',
    'Salvataggio, accanto al titolo',
  ]) {
    expect(
      scripts.filter((script) => script.includes(sentence)).length,
      sentence,
    ).toBe(0)
  }
})

test('the Home downloads no zod: its preview token is checked by a function', async ({
  page,
}) => {
  const scripts = await readHomeScripts(page)

  // `_zod` is the property zod puts on every schema.
  expect(scripts.filter((script) => script.includes('_zod')).length).toBe(0)
})

test('the Home stays within its script budget', async ({ page }) => {
  const scripts = await readHomeScripts(page)

  const gzipBytes = scripts.reduce(
    (sum, script) => sum + gzipSync(script, { level: 9 }).length,
    0,
  )
  expect(gzipBytes).toBeLessThanOrEqual(HOME_SCRIPTS_GZIP_BUDGET_BYTES)
})

test('the Home downloads no CMS page', async ({ page }) => {
  const scripts = await readHomeScripts(page)

  // Every CMS page renders inside `/cms`, the only one that counts the menu.
  // The CMS theme (a file Astryx generates imports it) holds no CMS page, so
  // it may come.
  expect(
    scripts.filter((script) => script.includes('getMenuCounts')).length,
  ).toBe(0)
})

test('the Home downloads none of the CMS copy', async ({ page }) => {
  const scripts = await readHomeScripts(page)

  // A sentence of the CMS's shared copy, written nowhere else.
  expect(
    scripts.filter((script) => script.includes('Accedi per modificare il sito'))
      .length,
  ).toBe(0)
})

test('the English Home downloads none of the Astryx overrides', async ({
  page,
}) => {
  const scripts = await readHomeScripts(page, '/en')

  // One sentence of each overrides table (it, fr, de), in no Astryx catalog.
  for (const sentence of [
    'Le date usano il',
    'Les dates utilisent le',
    'hinaus verschiebbar',
  ]) {
    expect(
      scripts.filter((script) => script.includes(sentence)).length,
      sentence,
    ).toBe(0)
  }
})
