import type { Page } from '@playwright/test'

import {
  applyCopyDifferences,
  applyThemeLineHeight,
  type CopyDifference,
} from './visual/mockup-differences'

/**
 * Where the project pages say something else than ProgettoView, and why. The
 * list is the whole of it: any other difference shows in the comparisons.
 *
 * - resolution 3: the dial counts from 00, the opening.
 * - resolution 12: one title and one kind per project (`title`, `tag`, `next`).
 * - ADR 0004: a figure Fonti does not list is left out (`tiles`, `copy`).
 * - a figure with no reading yet shows "n/d", with no date (`copy`).
 * - no placeholder ships: "Cosa ho imparato" waits for the owner.
 * - no invented period: madisoft goes on, as Percorso says.
 */
export const CHAPTER_IDS = [
  'apertura',
  'problema',
  'architettura',
  'ai',
  'limiti',
  'prossimo',
] as const

const CHAPTER_NAMES = [
  'Apertura',
  'Problema',
  'Architettura',
  'AI',
  'Limiti',
  'Prossimo',
]

interface ProjectDifferences {
  slug: string
  /** The mockup's title, where ours is another. */
  title?: readonly [string, string]
  /** The next project's title, where ours is another. */
  next?: readonly [string, string]
  /** The labels of the stat tiles with no source. */
  tiles: readonly string[]
  /** Other strings, by chapter. */
  copy: Partial<Record<number, readonly CopyDifference[]>>
}

const MADISOFT_TITLE = ['Gestionale per le scuole', 'Madisoft'] as const
const QR_TITLE = ['Ordini da QR', 'Ordini da QR per una pizzeria'] as const

export const PROJECTS: readonly ProjectDifferences[] = [
  {
    slug: 'madisoft',
    title: MADISOFT_TITLE,
    tiles: ['PR con test', 'Copertura righe', 'Review su PR backend'],
    copy: {
      0: [
        ['mar–nov 2026 · repo privato', 'mar 2026 — oggi · repo privato'],
        ['270', '282'],
      ],
      2: [['React 19 + Vite', 'React + Vite']],
      3: [
        [
          'Ho scritto AGENTS.md, un CODING_STANDARDS di 89 regole e una skill con 13 documenti; gli hook limitano cosa possono fare gli agenti. Copilot co-firma 6 dei miei 270 PR.',
          'Ho scritto AGENTS.md, un CODING_STANDARDS e una skill con i documenti del progetto; gli hook limitano cosa possono fare gli agenti.',
        ],
      ],
    },
  },
  {
    slug: 'sdk',
    tiles: ['File di test', 'Versioni mie su npm'],
    copy: {
      0: [
        ['8.489', 'n/d'],
        ['157/157', 'n/d'],
        ['Fonti: npm e GitHub, al 23 nov 2026.', 'Fonti: npm e GitHub.'],
      ],
      2: [
        [
          'Architettura esagonale; Zod 4, RxJS, axios, idb.',
          'Architettura esagonale; Zod, RxJS, axios, idb.',
        ],
      ],
      3: [
        [
          '9 commit su 157 fatti con Claude Code; il resto senza agenti.',
          'Claude Code in una parte dei commit; il resto senza agenti.',
        ],
      ],
      4: [
        [
          'Le versioni npm dopo la 2.1.1 sono uscite dopo la mia uscita da A-Cube: non sono mie.',
          'Le versioni npm uscite dopo la mia uscita da A-Cube non sono mie.',
        ],
      ],
    },
  },
  {
    slug: 'expo',
    next: QR_TITLE,
    tiles: ['Ultima versione', 'Stelle GitHub'],
    copy: {
      0: [
        ['2.150', 'n/d'],
        ['31/31', 'n/d'],
        ['Fonti: npm e GitHub, al 23 nov 2026.', 'Fonti: npm e GitHub.'],
      ],
    },
  },
  {
    slug: 'pizzeria',
    title: QR_TITLE,
    tiles: ['Commit miei', 'File di test', 'Co-firmati con Claude'],
    copy: {
      0: [
        ['Cliente reale · pizzeria', 'Cliente reale'],
        [
          'Fonte: GitHub (repo del cliente), al 23 nov 2026.',
          'Fonte: GitHub (repo del cliente).',
        ],
      ],
      1: [['[Una riga tua sul bisogno del cliente.]', '']],
      2: [
        ['Next 16', 'Next'],
        ['next-auth v5', 'next-auth'],
      ],
      3: [
        [
          '183 commit su 259 co-firmati con Claude, dentro regole e CI obbligatorie. Caso reale: una risposta del cliente poteva cambiare un ordine già deciso; chiuso con condizioni nella stessa transazione (commit b496ec2).',
          'Lavoro con Claude dentro regole e CI obbligatorie. Caso reale: una risposta del cliente poteva cambiare un ordine già deciso; chiuso con condizioni nella stessa transazione.',
        ],
      ],
    },
  },
  {
    slug: 'leco',
    tiles: ['PR', 'ADR'],
    copy: {
      0: [
        [
          'Fonte: GitHub (repo privati), al 23 nov 2026. Utenti: [da dichiarare].',
          'Fonte: GitHub (repo privati), al 23 nov 2026.',
        ],
      ],
      2: [
        ['API Laravel 13', 'API Laravel'],
        ['Terraform, 13 ADR, Sentry', 'Terraform, ADR, Sentry'],
      ],
      3: [
        [
          'AGENTS.md e CLAUDE.md in ogni repo, CI obbligatoria; 213 commit su 1.198 co-firmati con Claude.',
          'AGENTS.md e CLAUDE.md in ogni repo, CI obbligatoria.',
        ],
      ],
      4: [
        [
          'Costruito in cinque mesi fuori orario: volume alto, una persona sola.',
          'Costruito fuori orario: volume alto, una persona sola.',
        ],
      ],
    },
  },
  {
    slug: 'parseur',
    tiles: ['Giorni di lavoro', 'Commit', 'Provider LLM', 'File di test'],
    copy: {
      0: [
        ['Prototipo personale', 'Prototipo'],
        [
          'ott 2025 · 4 giorni · parseur.vercel.app',
          'ott 2025 · parseur.vercel.app',
        ],
      ],
      2: [
        ['Next 16', 'Next'],
        [
          'Tre retry su ogni passo della pipeline.',
          'Retry su ogni passo della pipeline.',
        ],
      ],
      4: [['Prototipo di 4 giorni.', 'Prototipo di pochi giorni.']],
    },
  },
  {
    slug: 'wortschatz',
    tiles: ['Commit', 'Giorni', 'Test'],
    copy: {
      0: [
        ['App personale', 'Progetto mio'],
        ['Fonte: GitHub pubblico, al 23 nov 2026.', 'Fonte: GitHub pubblico.'],
      ],
    },
  },
  {
    slug: 'bussola',
    tiles: ['Commit', 'File di test', 'ADR', 'Skill per agenti'],
    copy: {
      0: [
        ['In sviluppo · progetto mio', 'Progetto mio'],
        ['dal 31 ott 2026 · repo privato', 'da ott 2026 · repo privato'],
      ],
      3: [
        [
          '541 commit su 650 co-firmati con Claude: un agente a contesto vuoto per ticket, review su due assi. Caso: PR #104, tre buchi trovati dopo il merge e chiusi con 112 righe di test.',
          'Un agente a contesto vuoto per ticket, review su due assi. Caso reale: dopo il merge ho trovato dei buchi e li ho chiusi con test.',
        ],
      ],
    },
  },
  {
    slug: 'comanda',
    next: MADISOFT_TITLE,
    tiles: ['Schermate disegnate', 'Codice di prodotto', 'Commit'],
    copy: {
      0: [
        ['Specifica e design', 'Progetto mio'],
        [
          'Fonte: GitHub e canvas di design, al 23 nov 2026.',
          'Fonte: GitHub e canvas di design.',
        ],
      ],
      3: [
        [
          'Specifica, user story, flussi e oltre 300 schermate fatte con Claude; 33 commit su 33 co-firmati.',
          'Specifica, user story, flussi e schermate di design fatte con Claude.',
        ],
      ],
    },
  },
]

/**
 * What the page adds to this mockup: the breadcrumb (resolution 1), the place
 * and the links, and the previous project (resolution 6).
 * `project-details.spec.ts` asserts each.
 */
export function findAddedParts(page: Page) {
  return [
    page.getByRole('navigation', { name: 'Percorso di navigazione' }),
    page
      .locator('#apertura')
      .getByText(/^\d \/ 9$/)
      .locator('..'),
    page.locator('#prossimo').getByRole('link', { name: /^Lavoro precedente/ }),
  ]
}

/** The parts of the mockup that hold figures Fonti does not list. */
async function removeParts(
  mockup: Page,
  tiles: readonly string[],
  isLimits: boolean,
) {
  await mockup.evaluate(
    ({ labels, dropLearned }) => {
      for (const term of document.querySelectorAll('dt')) {
        if (labels.includes(term.textContent)) {
          term.parentElement?.remove()
        }
      }
      const list = document.querySelector('dl')
      if (list !== null && list.children.length === 0) {
        list.nextElementSibling?.remove()
        list.remove()
      }
      if (dropLearned) {
        document.querySelector('ul.up + div')?.remove()
      }
    },
    { labels: [...tiles], dropLearned: isLimits },
  )
}

/** A string the mockup repeats (a face's code, the next title). */
async function replaceEvery(mockup: Page, [from, to]: CopyDifference) {
  await mockup.evaluate(
    ([before, after]) => {
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
      )
      while (walker.nextNode() !== null) {
        const node = walker.currentNode
        node.textContent =
          node.textContent?.replaceAll(before, after) ?? node.textContent
      }
    },
    [from, to] as const,
  )
}

export async function applyProjectDifferences(
  mockup: Page,
  project: ProjectDifferences,
  chapterIndex: number,
) {
  await applyThemeLineHeight(mockup)
  // The mockup leaves `translateY(0)` on the chapter's text. It moves nothing,
  // but Linux draws text in a transformed box with other glyph edges.
  await mockup.evaluate(() => {
    for (const element of document.querySelectorAll<HTMLElement>('div')) {
      if (getComputedStyle(element).transform === 'matrix(1, 0, 0, 1, 0, 0)') {
        element.style.transform = 'none'
      }
    }
  })
  // ProgettoView names the purple pair and never defines it, so wortschatz's
  // faces and tag would be see-through: the values are Lavori.dc.html's.
  await mockup.addStyleTag({
    content:
      ':root{--color-background-purple:light-dark(#f7d5ff,#4a2f51);--color-text-purple:light-dark(#5c0e6c,#eaacf8)}',
  })
  if (chapterIndex === 0) {
    await removeParts(mockup, project.tiles, false)
  }
  if (chapterIndex === 4) {
    await removeParts(mockup, [], true)
  }
  const code = (title: string) => (title.split(' ')[0] ?? '').toUpperCase()
  if (project.title !== undefined) {
    const [drawn, ours] = project.title
    await replaceEvery(mockup, [drawn, ours])
    await replaceEvery(mockup, [code(drawn), code(ours)])
  }
  if (chapterIndex === 5 && project.next !== undefined) {
    await replaceEvery(mockup, project.next)
  }
  await applyCopyDifferences(mockup, [
    ...(project.copy[chapterIndex] ?? []),
    [
      `0${String(chapterIndex + 1)} / 06 · ${CHAPTER_NAMES[chapterIndex] ?? ''}`,
      `0${String(chapterIndex)} / 05 · ${CHAPTER_NAMES[chapterIndex] ?? ''}`,
    ],
  ])
}
