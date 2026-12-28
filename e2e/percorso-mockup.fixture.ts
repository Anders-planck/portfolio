import { expect, type Page } from '@playwright/test'

import {
  type CopyDifference,
  toDialDifference,
} from './visual/mockup-differences'

/**
 * Percorso's chapters (mockup `Percorso.dc.html`) and every difference of
 * copy between the mockup and the seed, with the rule that asks for it. The
 * figures the page reads from metrics are taken from the page.
 */

const readTexts = (page: Page, selector: string) =>
  page.locator(`section[data-active="true"] ${selector}`).allInnerTexts()

const toOneLine = (text: string | undefined) =>
  (text ?? '').replaceAll('\n', '')

/** The text after a bullet's dash. */
const toBulletText = (item: string | undefined) =>
  toOneLine(item).replace(/^—\s*/, '')

/**
 * The page's text, which must read `expected`, where `#` stands for a
 * metric's reading: a number, or "n/d" with no reading yet.
 */
function readFigureText(text: string | undefined, expected: string) {
  const actual = toBulletText(text)
  expect(actual.replace(/\d[\d.]*|n\/d/g, '#')).toBe(expected)
  return actual
}

interface PercorsoChapter {
  id: string
  /** Its name in the chapter index and the control. */
  name: string
  differences: (page: Page, mockup: Page) => Promise<CopyDifference[]>
}

const CHAPTERS: readonly PercorsoChapter[] = [
  {
    id: 'percorso',
    name: 'Inizio',
    differences: async (page) => {
      const [first, , , last] = await readTexts(page, 'dd')
      return [
        // ADR 0004: counts in words are figures with no source in Fonti.
        [
          'Due aziende, due lauree e i miei progetti fuori orario. Scorri: ogni tappa è una faccia del blocco.',
          'Aziende, lauree e i miei progetti fuori orario. Scorri: ogni tappa è una faccia del blocco.',
        ],
        // ADR 0004 and resolution 17: the figures are metrics. "quasi 4
        // anni", "2", "3" and "9" have no source in Fonti.
        ['Esperienza', 'Download/anno · SDK'],
        ['quasi 4 anni', readFigureText(first, '#')],
        ['2 · Unife', 'Unife'],
        ['3', 'FR · IT · EN'],
        ['Progetti', 'Download/anno · expo-mutual-tls'],
        ['9', readFigureText(last, '#')],
      ]
    },
  },
  {
    id: 'madisoft',
    name: 'Madisoft',
    differences: async (page, mockup) => {
      const [requests] = await readTexts(page, 'li')
      // Read by its place: its words name the employer's domain.
      const note = await mockup
        .locator('h2:has-text("Software Engineer · Madisoft") + p')
        .innerText()
      return [
        // PLAN, seed content: Madisoft is reserved, no product or domain.
        [note, 'Responsabile del frontend.'],
        // ADR 0004: Fonti's figure; the first request's number has no source.
        [
          '270 PR mergiati, il primo è il PR n. 1 del repo',
          readFigureText(requests, '# PR mergiati'),
        ],
        // ADR 0004: a version number is a figure.
        ['React 19', 'React'],
      ]
    },
  },
  {
    id: 'a-cube',
    name: 'A-Cube',
    differences: async (page) => {
      const [sdk, expo] = await readTexts(page, 'li')
      return [
        // ADR 0004: "sei" has no source.
        [
          'I primi sei mesi in parallelo alla triennale.',
          'I primi mesi in parallelo alla triennale.',
        ],
        [
          'SDK e-receipts: 157/157 commit, 8.489 download/anno',
          readFigureText(sdk, 'SDK e-receipts: #/# commit, # download/anno'),
        ],
        [
          'expo-mutual-tls: Swift e Kotlin, 2.150 download/anno',
          readFigureText(
            expo,
            'expo-mutual-tls: Swift e Kotlin, # download/anno',
          ),
        ],
      ]
    },
  },
  { id: 'unife', name: 'Studi', differences: () => Promise.resolve([]) },
  {
    id: 'progetti-miei',
    name: 'Progetti miei',
    differences: async (page) => {
      const [leco] = await readTexts(page, 'li')
      return [
        [
          'LECO: piattaforma learning, 1.072 commit, Sentry in produzione',
          readFigureText(
            leco,
            'LECO: piattaforma learning, # commit, Sentry in produzione',
          ),
        ],
      ]
    },
  },
  {
    id: 'competenze',
    name: 'Competenze',
    differences: () => Promise.resolve([]),
  },
]

export const PERCORSO_CHAPTERS: readonly PercorsoChapter[] = CHAPTERS.map(
  (chapter, index) => ({
    ...chapter,
    differences: async (page, mockup) => [
      ...(await chapter.differences(page, mockup)),
      toDialDifference(index, chapter.name),
    ],
  }),
)
