import AxeBuilder from '@axe-core/playwright'
import { type Browser, expect, type Page } from '@playwright/test'

import { expectSameCheckboxes, toCheckboxMasks } from './checkboxes'
import {
  type StubbedMutation,
  stubConvexQueriesByArgs,
} from './cms-content-stub'
import { test } from './cms-test'
import { toBoardWindow } from './fit-height'
import { waitForEntrances } from './stillness.fixture'
import { expectToOverlayCmsBoard, openForBoard } from './visual/cms-board'
import { stubConvexQueries } from './visual/convex-stub'

/**
 * Pubblica, Cronologia, Cestino, Attività, Accessi and Accesso against their
 * boards. The data is the boards' (answered on the wire, nothing seeded).
 * What the screens say differently is written into the board, and each
 * difference has one of these reasons:
 * - dates are in the CMS's format, as on Panoramica, not "oggi alle …";
 * - a row says how many warnings its document has, and the green notice
 *   that there are some: nothing is published without them in sight;
 * - the restore dialog also says that the translation itself is deleted;
 * - CronologiaRipristina lost the highlight of the document being restored:
 *   it is written back into the board;
 * - a release also says what it carried, a rollback effect which kind of
 *   document it is, and the rollback dialog where to look afterwards;
 * - the publish rules word their own findings, with field and language;
 * - "Seleziona tutto" is "Deseleziona tutto" once everything is chosen;
 * - the backend has no browser on a sign-in, no severity on a rule change
 *   and no title on a logged document;
 * - a version also shows what it changed against the one before it;
 * - a field is named as everywhere in the CMS: «Problema», not «Il problema».
 * The scheduled time is the browser's own control: it writes its empty
 * date in the language of the browser running the test, the same for the
 * board and for the page, so the two agree without a locale of their own.
 */

const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 11, day, hour, minute).getTime()
const NOW = at(22, 15)

const SUBTITLE = 'Un modulo Expo che autentica l’app con un certificato client.'
const LONGER_SUBTITLE =
  'Un modulo Expo che autentica l’app con un certificato client, con un’unica API TypeScript per iOS e Android.'

const change = (
  field: string,
  locale: string | null,
  before: string | null,
  after: string | null,
) => ({ field, locale, before, after })

const pending = (
  collection: string,
  [key, title]: readonly [string, string],
  isNew: boolean,
  changes: ReturnType<typeof change>[],
) => ({
  collection,
  key,
  title,
  revision: 1,
  change: isNew ? 'new' : 'edited',
  changes,
})

const finding = (
  key: string,
  rule: string,
  severity: 'block' | 'warn',
  locale: string,
) => ({
  rule,
  severity,
  field: 'title',
  locale,
  message: '',
  collection: 'project',
  key,
})

const release = (
  [releaseId, time]: readonly [string, number],
  note: string,
  title: string,
  isCurrent: boolean,
) => ({
  releaseId,
  kind: 'publish',
  status: 'published',
  note,
  at: time,
  failure: null,
  restoredReleaseId: null,
  documents: [{ collection: 'project', key: title, title }],
  warningCount: 0,
  isCurrent,
})

const version = (
  [versionId, createdAt]: readonly [string, number],
  note: string | null,
  changeCount: number,
  isLive: boolean,
) => ({ versionId, createdAt, kind: 'published', note, changeCount, isLive })

const versioned = (
  collection: string,
  title: string,
  versionCount: number,
  lastVersionAt: number,
) => ({ collection, key: title, title, versionCount, lastVersionAt })

const effect = (collection: string, title: string, key = title) => ({
  collection,
  key,
  title,
  effect: 'restored',
})

const trashed = (collection: string, title: string, deletedAt: number) => ({
  trashId: title,
  collection,
  key: title,
  title,
  deletedAt,
})

const event = (
  time: number,
  kind: string,
  more: object = {},
  /** The document's name, when the log's reader finds it. */
  title?: string,
) => ({
  at: time,
  entry: { kind, ...more },
  ...(title !== undefined && { title }),
})

const BOARD_DATA = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders Planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
  'publishing:getPendingChanges': {
    documents: [
      pending('project', ['expo', 'Expo Mutual TLS'], false, [
        change('subtitle', 'it', SUBTITLE, LONGER_SUBTITLE),
      ]),
      pending('note', ['review', 'Review agenti'], true, [
        change(
          'title',
          'en',
          null,
          'What I look for when I review an agent’s code',
        ),
        change(
          'description',
          'en',
          null,
          'Five typical agent mistakes, how I catch them and why no review is perfect.',
        ),
        ...Array.from({ length: 7 }, (_, index) =>
          change(`links.${String(index)}.label`, 'en', null, 'Link'),
        ),
      ]),
      pending('milestone', ['laurea', 'Triennale e magistrale'], false, [
        change(
          'note',
          'it',
          null,
          'I primi sei mesi in parallelo alla triennale.',
        ),
      ]),
      pending('project', ['vuoto', 'Progetto senza titolo'], true, [
        change('kind', null, null, 'personal'),
      ]),
    ],
    findings: [
      finding('expo', 'translation-coverage', 'warn', 'de'),
      finding('vuoto', 'placeholder', 'block', 'it'),
    ],
  },
  'publishing:listReleases': [
    release(
      ['r1', at(22, 12, 20)],
      'Pagine progetto nuove, numeri aggiornati',
      'Expo Mutual TLS',
      true,
    ),
    release(
      ['r2', at(21, 18, 40)],
      'Testi delle pagine per il telefono',
      'Comanda',
      false,
    ),
    release(
      ['r3', at(20, 11, 5)],
      'Tema, animazioni e navigazione',
      'LECO',
      false,
    ),
  ],
  'rules:listLiveViolations': [],
  'publishing:getRollbackPreview': {
    kind: 'effects',
    effects: [
      effect('project', 'Expo Mutual TLS'),
      effect('project', 'Comanda'),
      effect('appearance', 'Tema e animazioni', 'site'),
    ],
  },
  'history:listDocuments': {
    documents: [
      versioned('project', 'Expo Mutual TLS', 4, at(22, 12, 20)),
      versioned('project', 'SDK e-receipts', 3, at(22, 12, 20)),
      { ...versioned('page', 'Pagina · Home', 5, at(21, 18, 40)), key: 'home' },
      {
        ...versioned('appearance', 'Tema e animazioni', 2, at(21, 11, 5)),
        key: 'site',
      },
      versioned('note', 'Review agenti', 1, at(20, 10)),
      versioned('profile', 'Profilo', 3, at(20, 9)),
    ],
    isTruncated: false,
  },
  'history:listVersions': {
    versions: [
      version(['v1', at(22, 12, 20)], 'Pagine progetto nuove', 6, true),
      version(['v2', at(21, 18, 40)], 'Testi per il telefono', 2, false),
      version(['v3', at(21, 11, 5)], null, 1, false),
    ],
    hasMore: true,
  },
  'history:getVersionDetail': {
    kind: 'found',
    collection: 'project',
    key: 'expo',
    changesFromPrevious: [
      change(
        'title',
        'it',
        'Expo Mutual TLS: un modulo per autenticare l’app',
        'Expo Mutual TLS',
      ),
      change(
        'subtitle',
        'it',
        'Un modulo Expo che autentica l’app con un certificato client firmato dal server, con un’unica API TypeScript per iOS e Android.',
        LONGER_SUBTITLE,
      ),
    ],
    changesToDraft: [change('subtitle', 'it', LONGER_SUBTITLE, SUBTITLE)],
    droppedLocales: ['fr'],
  },
  'trash:listTrash': [
    trashed('project', 'Prototipo vecchio', at(22, 10, 12)),
    trashed('note', 'Appunti sulle review', at(20, 9)),
    trashed('milestone', 'Stage', at(18, 9)),
  ],
  'media:listDeletedMedia': [],
  'activity:listActivity': [
    event(at(22, 12, 20), 'published', { releaseId: 'r1', documentCount: 2 }),
    event(
      at(22, 10, 12),
      'moved-to-trash',
      { collection: 'project', key: 'vecchio' },
      'Prototipo vecchio',
    ),
    event(at(22, 9, 31), 'rule-setting-changed', {
      rule: 'translation-coverage',
    }),
    event(at(22, 9, 2), 'signed-in'),
    event(at(21, 18, 40), 'published', { releaseId: 'r2', documentCount: 2 }),
    event(
      at(21, 17, 15),
      'version-restored',
      { collection: 'page', key: 'home' },
      'Pagina · Home',
    ),
    event(at(21, 16, 58), 'reserved-term-added'),
  ],
  'sessions:listSessions': [
    {
      sessionId: 's1',
      createdAt: at(22, 9, 2),
      lastRefreshedAt: NOW,
      isCurrent: true,
    },
    {
      sessionId: 's2',
      createdAt: at(20, 21, 14),
      lastRefreshedAt: at(21, 23, 5),
      isCurrent: false,
    },
  ],
}

/**
 * Rewrites the board's texts under `scope`, every one equal to a `from`:
 * each must be there, so a difference cannot outlive its board.
 */
async function rewrite(
  mockup: Page,
  texts: readonly (readonly [from: string, to: string])[],
  scope = 'body',
): Promise<void> {
  const missing = await mockup.evaluate(
    ({ pairs, root }) => {
      const found = new Set<string>()
      for (const element of document.querySelectorAll(root)) {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const text = node as Text
          const pair = pairs.find(([from]) => text.data.trim() === from)
          if (pair !== undefined) {
            text.data = text.data.replace(pair[0], pair[1])
            found.add(pair[0])
          }
        }
      }
      return pairs.flatMap(([from]) => (found.has(from) ? [] : [from]))
    },
    { pairs: texts, root: scope },
  )
  if (missing.length > 0) {
    throw new Error(`texts the board no longer has: ${missing.join(' | ')}`)
  }
}

/**
 * The panel stays in the window, as the menu does (the helper's own rule):
 * Pubblica is taller than the window, and Cronologia's panel is.
 */
const writeStickyPanel = (mockup: Page) =>
  mockup.addStyleTag({
    content:
      '@media(min-width:821px){.dr{position:sticky;top:0;height:100vh;align-self:flex-start}}',
  })

/** Pubblica's board texts the real data words otherwise, for its banner's line. */
const toPubblicaTexts = (blockedLine: string) => async (mockup: Page) => {
  await writeStickyPanel(mockup)
  await rewrite(mockup, [
    ['Seleziona tutto', 'Deseleziona tutto'],
    ['Progetto · 1 campo', 'Progetto · 1 campo · 1 avviso'],
    [blockedLine, `${blockedLine} 1 avviso nelle righe qui sotto.`],
    ['Progetto · nuovo · 2 campi', 'Progetto · nuovo · 1 campo'],
    ['Oggi alle 12:20', '22 dic 2026, 12:20 · Progetto · Expo Mutual TLS'],
    ['Ieri alle 18:40', '21 dic 2026, 18:40 · Progetto · Comanda'],
    ['21 dicembre alle 11:05', '20 dic 2026, 11:05 · Progetto · LECO'],
  ])
}
const writePubblica = toPubblicaTexts('Una è bloccata: resta in bozza.')

const writeWarning = (mockup: Page) =>
  rewrite(mockup, [
    [
      'Il tedesco non c’è ancora: il sito mostrerà l’inglese.',
      'Manca la traduzione. Titolo · tedesco.',
    ],
  ])

const writeBlock = (mockup: Page) =>
  rewrite(mockup, [
    [
      'Manca il titolo · italiano.',
      'C’è un segnaposto tra parentesi quadre: scrivi il testo vero. Titolo · italiano.',
    ],
  ])

/** The rollback dialog's when and what, as Pubblica's other dates. */
const writeRollbackDialog = (mockup: Page) =>
  rewrite(
    mockup,
    [
      [
        'Il sito torna com’era ieri alle 18:40. Le tue bozze non cambiano e i controlli non girano di nuovo.',
        'Il sito torna com’era il 21 dic 2026, 18:40. Le tue bozze non cambiano e i controlli non girano di nuovo: dopo, qui sotto vedi se qualcosa online non rispetta più le regole.',
      ],
      ['Expo Mutual TLS', 'Progetto · Expo Mutual TLS'],
      ['Comanda', 'Progetto · Comanda'],
    ],
    '.dlg',
  )

const writeCronologia = (mockup: Page) =>
  rewrite(mockup, [
    ['Oggi alle 12:20', '22 dic 2026, 12:20'],
    ['Ieri alle 18:40', '21 dic 2026, 18:40'],
    ['21 dicembre', '21 dic 2026, 11:05'],
  ])

/** The board's one "20 dicembre" stands for two different times. */
const writeOldDates = (mockup: Page) =>
  mockup.evaluate(() => {
    const dates = [...document.querySelectorAll('.k')].filter(
      (element) => element.textContent === '20 dicembre',
    )
    dates.forEach((element, index) => {
      element.textContent = `20 dic 2026, ${index === 0 ? '10:00' : '09:00'}`
    })
  })

const writeList = async (mockup: Page) => {
  await writeOldDates(mockup)
  await writeCronologia(mockup)
}

const writePanel = async (mockup: Page) => {
  await writeStickyPanel(mockup)
  await writeList(mockup)
  await rewrite(mockup, [['21 dicembre alle 11:05', '21 dic 2026, 11:05']])
}

/**
 * CronologiaVersioni: a version a failed scheduled publish froze, the
 * initial version, and a line break the restore would add.
 */
const VERSIONS_DATA = {
  'history:listVersions': {
    versions: [
      version(['v1', at(22, 12, 20)], 'Pagine progetto nuove', 6, true),
      { ...version(['vf', at(22, 9)], null, 1, false), kind: 'never-online' },
      version(['v2', at(21, 18, 40)], 'Testi per il telefono', 2, false),
      { ...version(['v0', at(12, 9)], null, 1, false), kind: 'initial' },
    ],
    hasMore: false,
  },
  'history:getVersionDetail': {
    ...BOARD_DATA['history:getVersionDetail'],
    changesToDraft: [
      change(
        'problem',
        'it',
        'L’SDK e-receipts doveva parlare con un server che chiede un certificato client. Non c’era un modulo Expo con la stessa API su iOS e Android.',
        'L’SDK e-receipts doveva parlare con un server che chiede un certificato client.\nNon c’era un modulo Expo con la stessa API su iOS e Android.',
      ),
    ],
  },
}

const openFailedVersion = async (page: Page) => {
  await openRow(page, 'Expo Mutual TLS')
  await page.getByText('Programmata, non riuscita · 1 campo').click()
  await page.getByText('Cosa cambia in bozza se la ripristini').waitFor()
}

/** Its dates as the CMS writes them, and the field as the CMS names it. */
const writeVersions = async (mockup: Page) => {
  await writeStickyPanel(mockup)
  await writeList(mockup)
  await rewrite(mockup, [
    ['Oggi alle 09:00', '22 dic 2026, 09:00'],
    [
      '12 dicembre · com’era prima della prima pubblicazione',
      '12 dic 2026, 09:00 · com’era prima della prima pubblicazione',
    ],
    ['Il problema', 'Problema'],
  ])
}

const writeRestore = async (mockup: Page) => {
  await writePanel(mockup)
  await rewrite(
    mockup,
    [
      [
        'La bozza di Expo Mutual TLS torna a ieri alle 18:40. Perdi le modifiche non pubblicate, compresa la bozza in francese. Il sito non cambia finché non pubblichi.',
        'La bozza di Expo Mutual TLS torna alla versione del 21 dic 2026, 18:40. Perdi le modifiche non pubblicate, compresa la bozza in francese. Il sito non cambia finché non pubblichi. La versione non ha la traduzione in francese: viene eliminata.',
      ],
    ],
    '.dlg',
  )
}

const writeCestino = (mockup: Page) =>
  rewrite(mockup, [
    [
      'Progetto · eliminato oggi alle 10:12',
      'Progetto · eliminato il 22 dic 2026, 10:12',
    ],
    ['Nota · eliminato 20 dicembre', 'Nota · eliminato il 20 dic 2026, 09:00'],
    [
      'Tappa · eliminato 18 dicembre',
      'Tappa · eliminato il 18 dic 2026, 09:00',
    ],
  ])

/** Attività: the two scheduled releases PubblicaFallita shows failed. */
const ATTIVITA_DATA = {
  'activity:listActivity': BOARD_DATA['activity:listActivity'].flatMap((row) =>
    row.at === at(22, 12, 20)
      ? [
          event(at(22, 12, 30), 'schedule-failed', {
            releaseId: 'f1',
            reason: 'conflict',
          }),
          row,
          event(at(22, 11), 'schedule-failed', {
            releaseId: 'f3',
            reason: 'trash',
          }),
        ]
      : [row],
  ),
}

const writeAttivita = (mockup: Page) =>
  rewrite(mockup, [
    ['Traduzioni mancanti: avvisa', 'Traduzioni mancanti'],
    ['Con GitHub, da questo browser', 'Con GitHub'],
    ['Pagina Home', 'Pagina · Home'],
    // A publish also says how many documents went live.
    [
      'Pagine progetto nuove, numeri aggiornati',
      'Pagine progetto nuove, numeri aggiornati · 2 documenti',
    ],
    [
      'Testi delle pagine per il telefono',
      'Testi delle pagine per il telefono · 2 documenti',
    ],
  ])

const writeAccessi = (mockup: Page) =>
  rewrite(mockup, [
    ['Iniziata oggi alle 09:02', 'Iniziata il 22 dic 2026, 09:02'],
    ['Ultima attività adesso', 'Ultima attività il 22 dic 2026, 15:00'],
    ['Iniziata 20 dicembre alle 21:14', 'Iniziata il 20 dic 2026, 21:14'],
    [
      'Ultima attività ieri alle 23:05',
      'Ultima attività il 21 dic 2026, 23:05',
    ],
  ])

const press = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name }).first().click()
/** The network gone, and the page saying so under the button it stops. */
const goOffline = async (page: Page, note: string) => {
  await page.context().setOffline(true)
  await page.getByText(note).first().waitFor()
}
const PUBLISH_OFFLINE = 'Senza rete non si pubblica: riprova quando torna.'
const SESSIONS_OFFLINE =
  'Senza rete non si chiudono gli accessi: riprova quando torna.'
const openRow = (page: Page, text: string) =>
  // The row's title: a checkbox's hidden label says it too, and comes first.
  page
    .getByRole('listitem')
    .filter({ hasText: text })
    .getByText(text, { exact: true })
    .last()
    .click()

const openVersion = async (page: Page) => {
  await openRow(page, 'Expo Mutual TLS')
  // By its own line: the documents list says the same date.
  await page.getByText('Testi per il telefono · 2 campi').click()
  await page.getByText('Cosa cambia in bozza se la ripristini').waitFor()
}

interface Screen {
  path: string
  heading: string
  boards: string[]
  /** The boards' `i`, when not the one they open with. */
  state?: number
  /** What a board shows open, reached the way the owner reaches it. */
  act?: (page: Page) => Promise<void>
  prepare?: (mockup: Page) => Promise<void>
  data?: Record<string, unknown>
  /**
   * The data's longer lines make the page taller than the board's window: both
   * are shot in a window as tall as the board needs, so a sheet held to the
   * window's foot casts no shadow below it on the live page only.
   */
  isFitToBoard?: boolean
}

const all =
  (...writers: ((mockup: Page) => Promise<void>)[]) =>
  async (mockup: Page) => {
    for (const write of writers) {
      await write(mockup)
    }
  }

/** A picture of the board's colour: both pages show the same thumbnail. */
function toPicture(background: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="900"><rect width="100%" height="100%" fill="${background}"/></svg>`
  return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, srcSet: null }
}

/** The replaced file PubblicaMedia lists, with the board's two pictures. */
const REPLACED_MEDIA_DATA = {
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 5 },
  'publishing:getPendingChanges': {
    ...BOARD_DATA['publishing:getPendingChanges'],
    media: [
      {
        mediaId: 'pannello-comanda',
        fileName: 'pannello-comanda.png',
        objectKey: 'media/2/pannello-comanda.png',
        from: {
          bytes: 301_000,
          widthPx: 1440,
          heightPx: 900,
          preview: toPicture('#b9d7ff'),
        },
        to: {
          bytes: 318_000,
          widthPx: 1440,
          heightPx: 900,
          preview: toPicture('#7fb5ff'),
        },
        usages: [
          {
            collection: 'note',
            key: 'comanda',
            field: 'body',
            title: 'Comanda',
            locale: 'it',
            state: 'live',
          },
        ],
      },
    ],
  },
}

/** Where the site shows the file: a note's text, not a project chapter. */
const writeReplacedMedia = (mockup: Page) =>
  rewrite(mockup, [
    [
      'Alt, usi e codice restano gli stessi. Dopo la pubblicazione il sito mostra il file nuovo in Comanda · Problema.',
      'Alt, usi e codice restano gli stessi. Dopo la pubblicazione il sito mostra il file nuovo in Comanda · testo.',
    ],
  ])

/** PubblicaErrori: a deleted note still live and an emptied Profile text. */
const ERRORS_DATA = {
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 6 },
  'publishing:getPendingChanges': {
    ...BOARD_DATA['publishing:getPendingChanges'],
    documents: [
      ...BOARD_DATA['publishing:getPendingChanges'].documents.slice(0, 3),
      {
        collection: 'note',
        key: 'nota-vecchia',
        title: 'Nota vecchia',
        revision: -1,
        change: 'removal',
        changes: [],
        deletedAt: at(20, 9),
        slug: 'nota-vecchia',
      },
      ...BOARD_DATA['publishing:getPendingChanges'].documents.slice(3),
      pending('profile', ['main', 'Anders Planck'], false, [
        change('subtitle', 'it', 'Software Engineer.', null),
      ]),
    ],
    findings: [
      ...BOARD_DATA['publishing:getPendingChanges'].findings,
      {
        ...finding('main', 'profile-text', 'block', 'it'),
        collection: 'profile',
        field: 'subtitle',
      },
    ],
  },
}
/** AttivitaMedia: Attività with a media deleted for good and one restored. */
const MEDIA_ACTIVITY_DATA = {
  'activity:listActivity': BOARD_DATA['activity:listActivity'].flatMap((row) =>
    row.at === at(22, 9, 31)
      ? [
          event(at(22, 9, 40), 'media-deleted-forever', {
            fileName: 'bussola-chat.png',
          }),
          event(at(22, 9, 38), 'media-restored-from-trash', {
            fileName: 'og-review-agenti.png',
          }),
          row,
        ]
      : [row],
  ),
}

const writeErrors = toPubblicaTexts('Due sono bloccate: restano in bozza.')

/**
 * PubblicaFallita: a scheduled file swap a newer one overtook, one whose
 * media went to the Cestino, and a note the rules blocked when it came due.
 */
const FAILED_DATA = {
  'publishing:listReleases': [
    {
      ...release(
        ['f1', at(22, 12, 30)],
        'Copertina nuova di Expo Mutual TLS',
        '',
        false,
      ),
      status: 'failed',
      failure: 'file',
      documents: [],
    },
    {
      ...release(['f3', at(22, 11)], 'Schermata nuova di Bussola', '', false),
      status: 'failed',
      failure: 'trash',
      documents: [],
    },
    {
      ...release(['f2', at(22, 9)], 'Review agenti', '', false),
      status: 'failed',
      failure: 'rules',
      documents: [
        { collection: 'note', key: 'review', title: 'Review agenti' },
      ],
    },
    ...BOARD_DATA['publishing:listReleases'],
  ],
}

/** Its board draws them as Pubblica's other dates, and what each carried. */
const writeFailed = async (mockup: Page) => {
  await toPubblicaTexts('Una è bloccata: resta in bozza.')(mockup)
  await rewrite(mockup, [
    ['Programmata per oggi alle 12:30', 'Programmata per 22 dic 2026, 12:30'],
    ['Programmata per oggi alle 11:00', 'Programmata per 22 dic 2026, 11:00'],
    [
      'Programmata per oggi alle 09:00',
      'Programmata per 22 dic 2026, 09:00 · Nota · Review agenti',
    ],
  ])
}

const openRollback = async (page: Page) => {
  await press(page, /Torna qui: pubblicazione del 21 dic/)
  await page.getByRole('dialog').getByRole('listitem').first().waitFor()
}

/** PubblicaFallita's states: Pubblica's rows and dialog, the failures above. */
const FAILED: Pick<
  Screen,
  'path' | 'heading' | 'boards' | 'data' | 'isFitToBoard'
> = {
  path: '/cms/pubblica',
  heading: 'Pubblica',
  boards: ['PubblicaFallita', 'TPubblicaFallita'],
  data: FAILED_DATA,
  isFitToBoard: true,
}

const FAILED_SCREENS: Screen[] = [
  { ...FAILED, prepare: writeFailed },
  {
    ...FAILED,
    state: 0,
    act: (page) => openRow(page, 'Expo Mutual TLS'),
    prepare: all(writeFailed, writeWarning),
  },
  {
    ...FAILED,
    state: 1,
    // A failed release is named Review agenti too, further down.
    act: (page) => openRow(page, 'Nota · 9 campi · inglese'),
    prepare: writeFailed,
  },
  {
    ...FAILED,
    state: 2,
    act: (page) => openRow(page, 'Triennale e magistrale'),
    prepare: writeFailed,
  },
  {
    ...FAILED,
    state: 3,
    act: (page) => openRow(page, 'Progetto senza titolo'),
    prepare: all(writeFailed, writeBlock),
  },
  {
    ...FAILED,
    state: 4,
    act: openRollback,
    prepare: all(writeFailed, writeRollbackDialog),
  },
]

const SCREENS: Screen[] = [
  {
    path: '/cms/pubblica',
    heading: 'Pubblica',
    boards: ['TPubblica'],
    prepare: writePubblica,
  },
  {
    path: '/cms/pubblica',
    heading: 'Pubblica',
    boards: ['Pubblica', 'TPubblicaD'],
    isFitToBoard: true,
    act: (page) => openRow(page, 'Expo Mutual TLS'),
    prepare: all(writePubblica, writeWarning),
  },
  {
    path: '/cms/pubblica',
    heading: 'Pubblica',
    boards: ['TPubblicaMedia'],
    prepare: writePubblica,
    data: REPLACED_MEDIA_DATA,
  },
  {
    path: '/cms/pubblica',
    heading: 'Pubblica',
    boards: ['PubblicaMedia', 'TPubblicaMediaD'],
    isFitToBoard: true,
    act: (page) => openRow(page, 'pannello-comanda.png'),
    prepare: all(writePubblica, writeReplacedMedia),
    data: REPLACED_MEDIA_DATA,
  },
  {
    path: '/cms/pubblica',
    heading: 'Pubblica',
    boards: ['PubblicaErrori', 'TPubblicaErrori'],
    prepare: writeErrors,
    data: ERRORS_DATA,
  },
  {
    path: '/cms/pubblica',
    heading: 'Pubblica',
    boards: ['PubblicaErrori', 'TPubblicaErroriD'],
    isFitToBoard: true,
    state: 5,
    act: (page) => openRow(page, 'Nota vecchia'),
    prepare: writeErrors,
    data: ERRORS_DATA,
  },
  {
    path: '/cms/pubblica',
    heading: 'Pubblica',
    boards: ['PubblicaErrori', 'TPubblicaErroriD'],
    isFitToBoard: true,
    state: 6,
    act: (page) => openRow(page, 'Anders Planck'),
    prepare: writeErrors,
    data: ERRORS_DATA,
  },
  ...FAILED_SCREENS,
  {
    path: '/cms/pubblica',
    heading: 'Pubblica',
    boards: ['PubblicaBloccato', 'TPubblicaBloccato'],
    isFitToBoard: true,
    act: (page) => openRow(page, 'Progetto senza titolo'),
    prepare: all(writePubblica, writeBlock),
  },
  {
    path: '/cms/pubblica',
    heading: 'Pubblica',
    boards: ['PubblicaRitorno', 'TPubblicaRitorno'],
    act: openRollback,
    prepare: all(writePubblica, writeRollbackDialog),
  },
  {
    path: '/cms/cronologia',
    heading: 'Cronologia',
    boards: ['TCronologia'],
    prepare: writeList,
  },
  {
    path: '/cms/cronologia',
    heading: 'Cronologia',
    boards: ['Cronologia', 'TCronologiaD'],
    act: openVersion,
    prepare: writePanel,
  },
  {
    path: '/cms/cronologia',
    heading: 'Cronologia',
    boards: ['CronologiaVersioni', 'TCronologiaVersioni'],
    act: openFailedVersion,
    prepare: writeVersions,
    data: VERSIONS_DATA,
  },
  {
    path: '/cms/cronologia',
    heading: 'Cronologia',
    boards: ['CronologiaRipristina', 'TCronologiaRipristina'],
    act: async (page) => {
      await openVersion(page)
      await press(page, 'Ripristina in bozza')
      await page.getByText('Ripristinare questa versione?').waitFor()
    },
    prepare: writeRestore,
  },
  {
    path: '/cms/cestino',
    heading: 'Cestino',
    boards: ['Cestino', 'TCestino'],
    prepare: writeCestino,
  },
  {
    path: '/cms/cestino',
    heading: 'Cestino',
    boards: ['CestinoVuoto', 'TCestinoVuoto'],
    data: { 'trash:listTrash': [], 'media:listDeletedMedia': [] },
  },
  {
    path: '/cms/attivita',
    heading: 'Attività',
    boards: ['Attivita', 'TAttivita'],
    prepare: writeAttivita,
    data: ATTIVITA_DATA,
  },
  {
    path: '/cms/attivita',
    heading: 'Attività',
    boards: ['AttivitaMedia', 'TAttivitaMedia'],
    prepare: writeAttivita,
    data: MEDIA_ACTIVITY_DATA,
  },
  {
    path: '/cms/sessioni',
    heading: 'Accessi',
    boards: ['Accessi', 'TAccessi'],
    prepare: writeAccessi,
  },
  {
    path: '/cms/sessioni',
    heading: 'Accessi',
    boards: ['AccessiTermina', 'TAccessiTermina'],
    act: (page) => press(page, 'Termina tutte le sessioni'),
    prepare: writeAccessi,
  },
  {
    path: '/cms/sessioni',
    heading: 'Accessi',
    boards: ['AccessiOffline', 'TAccessiOffline'],
    act: async (page) => {
      await press(page, 'Termina tutte le sessioni')
      await goOffline(page, SESSIONS_OFFLINE)
    },
    prepare: writeAccessi,
  },
  {
    path: '/cms/pubblica',
    heading: 'Pubblica',
    boards: ['TPubblicaOffline'],
    act: (page) => goOffline(page, PUBLISH_OFFLINE),
    prepare: writePubblica,
  },
  {
    path: '/cms/pubblica',
    heading: 'Pubblica',
    boards: ['PubblicaOffline'],
    isFitToBoard: true,
    act: async (page) => {
      await goOffline(page, PUBLISH_OFFLINE)
      await openRow(page, 'Expo Mutual TLS')
    },
    prepare: all(writePubblica, writeWarning),
  },
]

const toFitWindow = async (
  page: Page,
  browser: Browser,
  board: string,
  { state, prepare }: Screen,
) => {
  const height = await toBoardWindow(page, {
    browser,
    board,
    ...(state !== undefined && { state }),
    prepare: prepare ?? (() => Promise.resolve()),
  })
  return async (mockup: Page) => {
    const width = mockup.viewportSize()?.width ?? 0
    await mockup.setViewportSize({ width, height })
  }
}

for (const screen of SCREENS) {
  const { path, heading, boards, state, act, prepare, data } = screen
  for (const board of boards) {
    const label = state === undefined ? board : `${board}-${String(state)}`
    test(`${heading} matches ${label}`, async ({ ownerPage, browser }) => {
      await ownerPage.clock.setFixedTime(NOW)
      await stubConvexQueries(ownerPage, { ...BOARD_DATA, ...data })
      await openForBoard(ownerPage, board, path)
      await ownerPage
        .getByRole('heading', { level: 1, name: heading })
        .waitFor()
      // The drafts notice comes with the menu's counts, after the page.
      await ownerPage.getByRole('status').first().waitFor()
      await act?.(ownerPage)
      // The pointer would otherwise rest on what it pressed and light it.
      await ownerPage.mouse.move(0, 0)
      const fitWindow =
        screen.isFitToBoard === true
          ? await toFitWindow(ownerPage, browser, board, screen)
          : undefined

      await expectToOverlayCmsBoard({
        page: ownerPage,
        browser,
        board,
        label,
        ...(state !== undefined && {
          state: Object.fromEntries([['i', state]]),
        }),
        prepare: async (mockup) => {
          await fitWindow?.(mockup)
          await prepare?.(mockup)
          if (path === '/cms/pubblica') {
            await expectSameCheckboxes(ownerPage, mockup)
          }
        },
        masks: await toCheckboxMasks(ownerPage),
      })
    })
  }
}

// One veil on the phone, read from the page: the sheet's backdrop gives way
// to the dialog's.
test('on the phone a restore over the version sheet leaves one veil', async ({
  ownerPage,
}) => {
  await ownerPage.clock.setFixedTime(NOW)
  await stubConvexQueries(ownerPage, BOARD_DATA)
  await openForBoard(ownerPage, 'TCronologiaRipristina', '/cms/cronologia')
  await ownerPage
    .getByRole('heading', { level: 1, name: 'Cronologia' })
    .waitFor()
  await openVersion(ownerPage)
  await press(ownerPage, 'Ripristina in bozza')
  await ownerPage.getByText('Ripristinare questa versione?').waitFor()

  const veils = await ownerPage.evaluate(() =>
    [...document.querySelectorAll('dialog[open]')].map(
      (dialog) => getComputedStyle(dialog, '::backdrop').backgroundColor,
    ),
  )
  expect(veils.length).toBeGreaterThan(1)
  expect(veils.filter((veil) => veil !== 'rgba(0, 0, 0, 0)')).toHaveLength(1)
})

const TRASHED_TITLES = ['Prototipo vecchio', 'Appunti sulle review', 'Stage']

for (const board of ['CestinoElimina', 'TCestinoElimina']) {
  for (const [row, title] of TRASHED_TITLES.entries()) {
    test(`Cestino asks before deleting for good, as ${board} row ${String(row)}`, async ({
      ownerPage,
      browser,
    }) => {
      await ownerPage.clock.setFixedTime(NOW)
      await stubConvexQueries(ownerPage, BOARD_DATA)
      await openForBoard(ownerPage, board, '/cms/cestino')
      await ownerPage.getByRole('status').first().waitFor()
      await press(ownerPage, `Elimina per sempre ${title}`)
      await ownerPage.getByText(`Eliminare per sempre ${title}?`).waitFor()
      await ownerPage.mouse.move(0, 0)

      await expectToOverlayCmsBoard({
        page: ownerPage,
        browser,
        board,
        label: `${board}-${String(row)}`,
        state: Object.fromEntries([
          ['i', 0],
          ['j', row],
        ]),
        prepare: writeCestino,
      })
    })
  }
}

/** CestinoErrori: a media in the list, and what each of its four states asks. */
const TRASHED_MEDIA = {
  mediaId: 'bussola-chat',
  fileName: 'bussola-chat.png',
  deletedAt: at(22, 9, 40),
}
/** By state: what is pressed, what answers, and the words that come. */
const TRASH_ERRORS: readonly {
  button: string
  mutation: string
  answer: StubbedMutation
  says: string
}[] = [
  {
    button: 'Elimina per sempre bussola-chat.png',
    mutation: 'media:deleteMediaForever',
    answer: { returns: { kind: 'in-use', places: 1 } },
    says: 'È di nuovo',
  },
  {
    button: 'Elimina per sempre bussola-chat.png',
    mutation: 'media:deleteMediaForever',
    answer: { fails: true },
    says: 'Eliminazione',
  },
  {
    button: 'Ripristina bussola-chat.png',
    mutation: 'media:restoreMedia',
    answer: {
      returns: { kind: 'restored' },
      then: { 'media:listDeletedMedia': [] },
    },
    says: 'Ripristinato in Media',
  },
  {
    button: 'Ripristina Appunti sulle review',
    mutation: 'trash:restore',
    answer: { returns: { kind: 'slug-taken', slug: 'review-agenti' } },
    says: '/note/',
  },
  {
    button: 'Elimina per sempre bussola-chat.png',
    mutation: 'media:deleteMediaForever',
    answer: { returns: { kind: 'in-history' } },
    says: 'La mostra una pubblicazione',
  },
]

for (const board of ['CestinoErrori', 'TCestinoErrori']) {
  for (const [
    state,
    { button, mutation, answer, says },
  ] of TRASH_ERRORS.entries()) {
    test(`Cestino says what went wrong, as ${board} state ${String(state)}`, async ({
      ownerPage,
      browser,
    }) => {
      await ownerPage.clock.setFixedTime(NOW)
      await stubConvexQueriesByArgs(
        ownerPage,
        { ...BOARD_DATA, 'media:listDeletedMedia': [TRASHED_MEDIA] },
        Object.fromEntries([[mutation, answer]]),
      )
      await openForBoard(ownerPage, board, '/cms/cestino')
      await ownerPage.getByRole('status').first().waitFor()
      await press(ownerPage, button)
      const dialog = ownerPage.getByRole('dialog')
      const isDelete = mutation === 'media:deleteMediaForever'
      if (isDelete) {
        await dialog.getByRole('button', { name: 'Elimina per sempre' }).click()
      }
      await (isDelete ? dialog : ownerPage.getByRole('main'))
        .getByText(says)
        .waitFor()
      await ownerPage.mouse.move(0, 0)

      await expectToOverlayCmsBoard({
        page: ownerPage,
        browser,
        board,
        label: `${board}-${String(state)}`,
        state: Object.fromEntries([
          ['i', state],
          ['j', 3],
        ]),
        prepare: all(writeCestino, (mockup) =>
          rewrite(mockup, [
            [
              'Media · eliminato oggi alle 09:40',
              'Media · eliminato il 22 dic 2026, 09:40',
            ],
          ]),
        ),
      })
    })
  }
}

for (const board of ['Accesso', 'TAccesso']) {
  test(`Accesso matches ${board}`, async ({ page, browser }) => {
    await openForBoard(page, board, '/cms')
    await page.getByRole('button', { name: 'Accedi con GitHub' }).waitFor()

    await expectToOverlayCmsBoard({ page, browser, board })
  })
}

for (const board of ['AccessoErrore', 'TAccessoErrore']) {
  test(`an expired sign-in matches ${board}`, async ({ page, browser }) => {
    await openForBoard(page, board, '/cms?convexAuthError=expired')
    await page.getByRole('alert').waitFor()

    await expectToOverlayCmsBoard({ page, browser, board })
  })
}

for (const board of ['AccessoNegato', 'TAccessoNegato']) {
  test(`a wrong account matches ${board}`, async ({ ownerPage, browser }) => {
    await stubConvexQueries(ownerPage, {
      'users:getViewer': { status: 'not-owner' },
    })
    await openForBoard(ownerPage, board, '/cms')
    await ownerPage.getByRole('button', { name: 'Esci' }).waitFor()

    await expectToOverlayCmsBoard({ page: ownerPage, browser, board })
  })
}

/** Each screen, with what is open on it, and the widths no board covers. */
const OPEN_SCREENS = [
  [
    'Pubblica',
    '/cms/pubblica',
    (page: Page) => openRow(page, 'Expo Mutual TLS'),
  ],
  ['Cronologia', '/cms/cronologia', openVersion],
  ['Cestino', '/cms/cestino', undefined],
  ['Attività', '/cms/attivita', undefined],
  ['Accessi', '/cms/sessioni', undefined],
] as const

for (const [heading, path, act] of OPEN_SCREENS) {
  for (const width of [320, 390, 768, 1024]) {
    test(`${heading} at ${String(width)}px fits, with no axe violations`, async ({
      ownerPage,
    }) => {
      await ownerPage.clock.setFixedTime(NOW)
      await ownerPage.setViewportSize({ width, height: 900 })
      await stubConvexQueries(ownerPage, BOARD_DATA)
      await ownerPage.goto(path)
      await ownerPage
        .getByRole('heading', { level: 1, name: heading })
        .waitFor()
      await act?.(ownerPage)
      await waitForEntrances(ownerPage)

      const overflow = await ownerPage.evaluate(() => {
        const wide = document.documentElement.scrollWidth - window.innerWidth
        // A title or a line cut short (an ellipsis, a clipped box).
        const cut = [...document.querySelectorAll('span, p, h1, h2, h3, b')]
          .filter(
            (element) =>
              element.scrollWidth > element.clientWidth + 1 &&
              getComputedStyle(element).overflowX === 'hidden' &&
              element.getBoundingClientRect().width > 1,
          )
          .map((element) => element.textContent)
        return { wide, cut }
      })
      expect(overflow.wide).toBeLessThanOrEqual(0)
      if (width === 1024) {
        expect(overflow.cut).toEqual([])
      }
      if (width < 768) {
        const small = await ownerPage.evaluate(() =>
          [
            ...document.querySelectorAll(
              'button, a[href], input:not([type=checkbox]), textarea',
            ),
          ]
            .map((element) => ({
              name: element.getAttribute('aria-label') ?? element.textContent,
              // A row that opens something takes the touch as a whole (the
              // keyboard test below presses one by its padding).
              box: (element.matches('li button:not(.astryx-button)')
                ? (element.closest('li') ?? element)
                : element
              ).getBoundingClientRect(),
            }))
            .filter(({ box }) => box.width > 1 && box.height > 1)
            .filter(({ box }) => box.height < 44)
            .map(({ name, box }) => `${name} ${String(box.height)}`),
        )
        expect(small).toEqual([])
      }
      expect(
        (await new AxeBuilder({ page: ownerPage }).analyze()).violations,
      ).toEqual([])
    })
  }
}

test('the panel opens by keyboard and Escape gives the focus back', async ({
  ownerPage,
}) => {
  await stubConvexQueries(ownerPage, BOARD_DATA)
  await ownerPage.goto('/cms/pubblica')
  const row = ownerPage.getByRole('button', { name: /Expo Mutual TLS/ }).first()
  await row.press('Enter')
  const panel = ownerPage.getByRole('complementary')
  await expect(panel.getByText('Cosa cambia')).toBeVisible()

  await ownerPage.keyboard.press('Escape')

  await expect(panel).toHaveCount(0)
  await expect(row).toBeFocused()

  // The row's own padding, above its two lines, opens it too.
  await ownerPage
    .getByRole('listitem')
    .filter({ hasText: 'Review agenti' })
    .first()
    // eslint-disable-next-line id-length -- Playwright's own point.
    .click({ position: { x: 200, y: 3 } })
  await expect(panel.getByText('Cosa cambia')).toBeVisible()
})

for (const width of [320, 390, 768, 1024]) {
  test(`Accesso at ${String(width)}px fits, with no axe violations`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/cms')
    await page.getByRole('button', { name: 'Accedi con GitHub' }).waitFor()
    await waitForEntrances(page)

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0)
    for (const target of await page.locator('main button, main a').all()) {
      expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    }
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations).toEqual([])
  })
}

test('a long release note is read whole on a wide screen', async ({
  ownerPage,
}) => {
  const note = 'Una nota lunga, da leggere per intero. '.repeat(6).trim()
  await stubConvexQueries(ownerPage, {
    ...BOARD_DATA,
    'publishing:listReleases': [
      release(['r1', at(22, 12, 20)], note, 'Comanda', true),
    ],
  })
  await ownerPage.goto('/cms/pubblica')

  const clipped = await ownerPage
    .getByText(note, { exact: true })
    .evaluate((element) => {
      // Any box around the text that hides what overflows it.
      for (let box = element; box.tagName !== 'UL';) {
        if (box.scrollWidth > box.clientWidth + 1) return true
        if (box.parentElement === null) break
        box = box.parentElement
      }
      return false
    })
  expect(clipped).toBe(false)
})

test('many findings in the panel stay each inside its own box', async ({
  ownerPage,
}) => {
  await ownerPage.setViewportSize({ width: 390, height: 560 })
  await stubConvexQueries(ownerPage, {
    ...BOARD_DATA,
    'publishing:getPendingChanges': {
      ...BOARD_DATA['publishing:getPendingChanges'],
      findings: ['en', 'fr', 'de', 'en', 'fr', 'de'].map((locale) =>
        finding('expo', 'translation-coverage', 'warn', locale),
      ),
    },
  })
  await ownerPage.goto('/cms/pubblica')
  await ownerPage.getByRole('button', { name: /^Expo Mutual TLS/ }).click()
  await ownerPage.getByRole('status').last().waitFor()

  const boxes = await ownerPage
    .getByRole('dialog')
    .getByRole('status')
    .evaluateAll((notices) =>
      notices.map((notice) => ({
        words: notice.lastElementChild?.getBoundingClientRect().height ?? 0,
        room: notice.getBoundingClientRect().height,
      })),
    )
  const drawn = boxes.filter(({ words }) => words > 0)
  expect(drawn).toHaveLength(6)
  // The words and the notice's 8px above and under them.
  expect(drawn.filter(({ words, room }) => words + 16 > room + 1.5)).toEqual([])
})

test('a long pending title is read whole beside the open panel', async ({
  ownerPage,
}) => {
  const title = 'Un titolo lungo, da leggere per intero. '.repeat(4).trim()
  await stubConvexQueries(ownerPage, {
    ...BOARD_DATA,
    'publishing:getPendingChanges': {
      documents: [pending('project', ['lungo', title], false, [])],
      findings: [],
    },
  })
  await ownerPage.goto('/cms/pubblica')
  await ownerPage.getByRole('button', { name: title }).first().click()
  await ownerPage.getByRole('button', { name: 'Chiudi' }).waitFor()

  const isClipped = await ownerPage
    .locator('li')
    .getByText(title, { exact: true })
    .evaluate((element) => {
      for (let box = element; box.tagName !== 'UL';) {
        if (box.scrollWidth > box.clientWidth + 1) return true
        if (box.parentElement === null) break
        box = box.parentElement
      }
      return false
    })
  expect(isClipped).toBe(false)
})
