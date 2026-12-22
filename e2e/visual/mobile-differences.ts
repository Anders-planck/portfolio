import { expect, type Page } from '@playwright/test'

import { applyCopyDifferences } from './mockup-differences'
import { readLiveFacts, writeNoteDifferences } from './note-differences'

/**
 * HomeMobile's words that differ from the live Home: the texts are the
 * published ones (CODING_STANDARDS DATA-05), figures come from a Metric and
 * none is written by hand (ADR 0004).
 */
export async function writeHomeMobileDifferences(mockup: Page) {
  await applyCopyDifferences(mockup, [
    // The seed's heading and lead, without the mockup's counts.
    ['Quattro strati', 'Gli strati'],
    [
      'Leggo il diff prima del merge e cerco cinque problemi:',
      'Leggo il diff prima del merge e cerco questi problemi:',
    ],
    ['Tutti i 9 lavori →', 'Tutti i lavori →'],
    ["03 / Come uso l'AI", '03 / Come uso l’AI'],
    // Under a slab's title the site shows the project's line.
    ['8.489 download/anno', 'TypeScript per Node e React Native'],
    ['Swift · Kotlin · 31/31', 'Swift + Kotlin, un’API sola'],
    ['in produzione · Next 16', 'Cucina in tempo reale'],
  ])
}

/** A live line with its figures masked, checked against the words around them. */
function readFigureLine(text: string | undefined, expected: string): string {
  const line = (text ?? '').replace(/^—\s*/, '').replaceAll('\n', '')
  expect(line.replace(/\d[\d.]*|n\/d/g, '#')).toBe(expected)
  return line
}

/**
 * PercorsoMobile's words that differ from the live Percorso: the desktop
 * board's differences (`percorso-mockup.fixture.ts`: ADR 0004, figures are
 * metrics; the mobile board already keeps the employer reserved).
 */
export async function writePercorsoMobileDifferences(mockup: Page, page: Page) {
  const figures = await page.getByRole('main').locator('dd').allInnerTexts()
  const bullets = await page.getByRole('main').locator('li').allInnerTexts()
  const bulletAt = (start: string) =>
    bullets.find((bullet) => bullet.includes(start))
  await applyCopyDifferences(mockup, [
    // The published lead: it speaks of the Block, which phones do not show.
    [
      'Due aziende, due lauree e i miei progetti fuori orario.',
      'Aziende, lauree e i miei progetti fuori orario. Scorri: ogni tappa è una faccia del blocco.',
    ],
    ['Esperienza', 'Download/anno · SDK'],
    ['quasi 4 anni', readFigureLine(figures[0], '#')],
    ['2 · Unife', 'Unife'],
    ['3', 'FR · IT · EN'],
    ['Progetti', 'Download/anno · expo-mutual-tls'],
    ['9', readFigureLine(figures[3], '#')],
    [
      '270 PR mergiati',
      readFigureLine(bulletAt('PR mergiati'), '# PR mergiati'),
    ],
    [
      'I primi sei mesi in parallelo alla triennale.',
      'I primi mesi in parallelo alla triennale.',
    ],
    [
      'SDK e-receipts: 157/157 commit, 8.489 download/anno',
      readFigureLine(
        bulletAt('SDK e-receipts:'),
        'SDK e-receipts: # commit, # download/anno',
      ),
    ],
    [
      'expo-mutual-tls: Swift e Kotlin, 2.150 download/anno',
      readFigureLine(
        bulletAt('expo-mutual-tls:'),
        'expo-mutual-tls: Swift e Kotlin, # download/anno',
      ),
    ],
    [
      'LECO: piattaforma learning, 1.072 commit, Sentry in produzione',
      readFigureLine(
        bulletAt('LECO:'),
        'LECO: piattaforma learning, # commit, Sentry in produzione',
      ),
    ],
  ])
}

/** NoteMobile draws the same list as mockup Note, with the same differences. */
export async function writeNoteMobileDifferences(mockup: Page, page: Page) {
  await writeNoteDifferences(await readLiveFacts(page), false)(mockup)
}

/**
 * NotaMobile's differences, as the desktop board's (`nota-fidelity.spec.ts`):
 * "360" in words (ADR 0004); no link to an unpublished note (resolution 12);
 * no translation published by the seed; the date and reading time of the note
 * as published.
 */
export async function writeNotaMobileDifferences(mockup: Page, page: Page) {
  const meta = page.getByRole('article').locator('> *').first()
  const [date, , time] = await meta.locator('> *').allInnerTexts()
  await mockup.evaluate(
    ({ date, time }) => {
      const meta = document.querySelector('article > span')
      meta?.children[0]?.replaceChildren(date)
      meta?.children[2]?.replaceChildren(time)
      Array.from(meta?.children ?? [])
        .slice(5)
        .forEach((extra) => {
          extra.remove()
        })
      document.querySelector('article footer')?.remove()
    },
    { date: date ?? '', time: time ?? '' },
  )
  const paragraph = mockup.locator('#perche + p')
  await paragraph.evaluate((element) => {
    element.textContent =
      element.textContent?.replace('360', 'trecentosessanta') ?? ''
  })
}
