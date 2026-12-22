import type { Page } from '@playwright/test'

import {
  applyThemeLineHeight,
  type CopyDifference,
} from './visual/mockup-differences'

/**
 * Where the project pages say something else than ProgettoView, and why. The
 * list is the whole of it: any other difference shows in the comparisons.
 * The differences are written into the mockup's data, so the mockup lays
 * them out itself.
 *
 * - ADR 0004: a figure Fonti does not list is left out (`tiles` and the
 *   counts in a sentence), and a source with no metric has no date.
 * - resolution 12: one title and one kind per project.
 * - no placeholder ships: "Cosa ho imparato" waits for the owner.
 * - no invented period: madisoft goes on, as Percorso says.
 * - madisoft is reserved and its Copilot count has no source: no sentence, no
 *   percentage, no bar.
 * - LECO's commits counted on every branch are 1.203, not 1.198.
 */
export const CHAPTER_IDS = [
  'apertura',
  'problema',
  'architettura',
  'ai',
  'limiti',
  'prossimo',
] as const

interface ProjectDifferences {
  slug: string
  /** The labels of the stat tiles with no source. */
  tiles: readonly string[]
  /** Other strings of the project's data, each there once. */
  edits: readonly CopyDifference[]
}

export const PROJECTS: readonly ProjectDifferences[] = [
  {
    slug: 'madisoft',
    tiles: ['PR con test', 'Copertura righe', 'Review su PR backend'],
    edits: [
      ['mar–nov 2026 · repo privato', 'mar 2026 — oggi · repo privato'],
      ["'270'", "'282'"],
      ['React 19 + Vite', 'React + Vite'],
      [
        'un CODING_STANDARDS di 89 regole e una skill con 13 documenti',
        'un CODING_STANDARDS e una skill con i documenti del progetto',
      ],
      [' Copilot co-firma 6 dei miei 270 PR.', ''],
    ],
  },
  {
    slug: 'sdk',
    tiles: ['File di test', 'Versioni mie su npm'],
    edits: [
      ['Zod 4, RxJS', 'Zod, RxJS'],
      [
        'Le versioni npm dopo la 2.1.1 sono uscite dopo la mia uscita da A-Cube: non sono mie.',
        'Le versioni npm uscite dopo la mia uscita da A-Cube non sono mie.',
      ],
    ],
  },
  {
    slug: 'expo',
    tiles: ['Ultima versione', 'Stelle GitHub'],
    edits: [],
  },
  {
    slug: 'pizzeria',
    tiles: ['Commit miei', 'File di test'],
    edits: [
      ['Cliente reale · pizzeria', 'Cliente reale'],
      ['[Una riga tua sul bisogno del cliente.]', ''],
      ["'Next 16'", "'Next'"],
      ['next-auth v5', 'next-auth'],
      // The commit hash has no source (ADR 0004).
      [' (commit b496ec2)', ''],
    ],
  },
  {
    slug: 'leco',
    tiles: ['PR', 'ADR'],
    edits: [
      [' Utenti: [da dichiarare].', ''],
      ['API Laravel 13', 'API Laravel'],
      ['Terraform, 13 ADR, Sentry', 'Terraform, ADR, Sentry'],
      ['su 1.198 co-firmati', 'su 1.203 co-firmati'],
      ['Costruito in cinque mesi fuori orario', 'Costruito fuori orario'],
    ],
  },
  {
    slug: 'parseur',
    tiles: ['Giorni di lavoro', 'Provider LLM', 'File di test'],
    edits: [
      ['Prototipo personale', 'Prototipo'],
      // The four days are a count with no metric.
      ['ott 2025 · 4 giorni', 'ott 2025'],
      ["'Next 16'", "'Next'"],
      ['Tre retry', 'Retry'],
      ['Prototipo di 4 giorni.', 'Prototipo di pochi giorni.'],
    ],
  },
  {
    slug: 'wortschatz',
    tiles: ['Commit', 'Giorni', 'Ripetizione', 'Test'],
    edits: [
      ['App personale', 'Progetto mio'],
      [', al 23 nov 2026.', '.'],
    ],
  },
  {
    slug: 'bussola',
    tiles: ['File di test', 'ADR', 'Skill per agenti'],
    edits: [
      ['In sviluppo · progetto mio', 'Progetto mio'],
      ['dal 31 ott 2026 · repo privato', 'da ott 2026 · repo privato'],
      // PR #104 and its 112 lines have no source (ADR 0004).
      [
        'Caso: PR #104, tre buchi trovati dopo il merge e chiusi con 112 righe di test.',
        'Caso reale: dopo il merge ho trovato dei buchi e li ho chiusi con test.',
      ],
    ],
  },
  {
    slug: 'comanda',
    tiles: ['Schermate disegnate', 'Codice di prodotto'],
    edits: [
      ['Specifica e design', 'Progetto mio'],
      // The count of screens has no source (ADR 0004).
      ['oltre 300 schermate', 'schermate di design'],
    ],
  },
]

/** The share of work with an agent the pages have no reading for. */
const MISSING_SHARE = /madisoft: \[6, 270, [^\]]*\], /
/** LECO's total, as counted. */
const LECO_SHARE: CopyDifference = ['leco: [213, 1198,', 'leco: [213, 1203,']

function replaceOnce(text: string, [from, to]: CopyDifference): string {
  if (text.split(from).length !== 2) {
    throw new Error(`not once in the mockup: ${from}`)
  }
  return text.replace(from, () => to)
}

/** A stat tile of the mockup's data, `['label', 'value']`, taken out. */
function removeTile(block: string, label: string): string {
  const tile = new RegExp(`\\['${label}', '[^']*'\\](, )?`)
  if (!tile.test(block)) {
    throw new Error(`no tile ${label} in the mockup`)
  }
  return block.replace(tile, '').replace(', ]), source', ']), source')
}

/** The mockup's source with one project's differences in its data. */
function applyToProject(source: string, project: ProjectDifferences): string {
  const start = source.indexOf(`      ${project.slug}: mk({`)
  const next = source.indexOf(': mk({', start + project.slug.length + 12)
  const end = next === -1 ? source.indexOf('  extra(slug)', start) : next
  if (start === -1 || end === -1) {
    throw new Error(`no data for ${project.slug} in the mockup`)
  }
  const block = project.edits.reduce(
    replaceOnce,
    project.tiles.reduce(removeTile, source.slice(start, end)),
  )
  return source.slice(0, start) + block + source.slice(end)
}

/**
 * Every project's differences: a page also shows its neighbours' titles and
 * faces.
 */
export function rewriteMockupSource(source: string): string {
  const shares = replaceOnce(source.replace(MISSING_SHARE, ''), LECO_SHARE)
  return PROJECTS.reduce(applyToProject, shares)
}

/** What the data cannot say: the theme's line-height and the unwritten card. */
export async function applyProjectDifferences(mockup: Page) {
  await applyThemeLineHeight(mockup)
  await removeUnwritten(mockup)
}

/** A figure alone has nothing under it for a divider to part it from. */
async function removeLoneDivider(mockup: Page) {
  await mockup.evaluate(() => {
    const figures = document.querySelectorAll('dl dd')
    const lead = figures.length === 1 ? figures[0]?.parentElement : null
    // A desktop board's: a phone board draws no divider under it.
    if (lead?.style.alignItems === 'baseline') {
      lead.style.borderBottom = 'none'
      lead.style.paddingBottom = '0'
    }
  })
}

/** What has nothing to show is left out (a phone board's line-height is set). */
export async function removeUnwritten(mockup: Page) {
  await removeLoneDivider(mockup)
  await mockup.evaluate(() => {
    document.querySelector('ul.up + div')?.remove()
    // With no figure left there is no card and no source line.
    const figures = document.querySelector('dl')
    if (figures?.textContent.trim() === '') {
      figures.nextElementSibling?.remove()
      figures.remove()
    }
    for (const paragraph of document.querySelectorAll('p')) {
      if (paragraph.textContent.trim() === '') {
        paragraph.remove()
      }
    }
  })
}
