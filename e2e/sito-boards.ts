import type { Page } from '@playwright/test'

/**
 * The data of the "Sito" boards, answered on the wire like
 * `visual/convex-stub.ts`, with one thing more: a value may depend on the
 * query's arguments, since a screen reads several drafts through one query.
 */

type Answer = unknown

interface ClientMessage {
  modifications?: {
    queryId: number
    udfPath?: string
    args?: Record<string, unknown>[]
  }[]
}

interface ServerMessage {
  modifications?: { queryId: number; type: string; value?: unknown }[]
}

const SHELL_ANSWERS: Record<string, Answer> = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
}

/** The time every board says it was saved at, in the machine's zone. */
export const BOARD_SAVED_AT = new Date(2026, 11, 22, 14, 32).getTime()

/**
 * Stubs the shell's queries and the screen's: `values` by query path,
 * `drafts` (`content:getEditableDraft`) by the draft's collection.
 */
export async function stubSiteBoard(
  page: Page,
  values: Readonly<Record<string, Answer>>,
  drafts: Readonly<Record<string, Answer>> = {},
): Promise<void> {
  const answers = { ...SHELL_ANSWERS, ...values }
  await page.routeWebSocket(/\/api\/.*sync/, (socket) => {
    const server = socket.connectToServer()
    const stubbed = new Map<number, Answer>()
    socket.onMessage((message) => {
      const sent = JSON.parse(String(message)) as ClientMessage
      for (const { queryId, udfPath, args } of sent.modifications ?? []) {
        if (udfPath === undefined) {
          continue
        }
        const collection = String(args?.[0]?.collection)
        if (udfPath === 'content:getEditableDraft' && collection in drafts) {
          stubbed.set(queryId, drafts[collection])
        } else if (udfPath in answers) {
          stubbed.set(queryId, answers[udfPath])
        }
      }
      server.send(message)
    })
    server.onMessage((message) => {
      const received = JSON.parse(String(message)) as ServerMessage
      for (const change of received.modifications ?? []) {
        if (stubbed.has(change.queryId)) {
          change.type = 'QueryUpdated'
          change.value = stubbed.get(change.queryId)
        }
      }
      socket.send(JSON.stringify(received))
    })
  })
}

const chapter = (key: string, scrollShare: number, source: string) => ({
  key,
  scrollShare,
  isVisible: true,
  source,
})

const chapterCopy = (
  chapterKey: string,
  eyebrow: string,
  title: string,
  ctas: { label: string; href: string }[] = [],
) => ({ chapterKey, eyebrow, title, body: '', points: [], ctas })

/** Home's six chapters as `Pagine` draws them. */
export const BOARD_PAGE_DRAFT = {
  collection: 'page',
  revision: 3,
  savedAt: BOARD_SAVED_AT,
  fields: {
    chapters: [
      chapter('hero', 15, 'profile'),
      chapter('discipline', 18, 'faces'),
      chapter('lavori', 20, 'projects'),
      chapter('ai', 16, 'page'),
      chapter('percorso', 16, 'milestones'),
      chapter('contatti', 15, 'contacts'),
    ],
  },
  content: {
    chapters: [
      chapterCopy('hero', 'Hero', ''),
      chapterCopy(
        'discipline',
        'Discipline',
        'Quattro strati dello stesso lavoro.',
      ),
      chapterCopy('lavori', 'Lavori', 'Ogni lastra è un progetto.', [
        { label: 'Tutti i lavori', href: '/lavori' },
      ]),
      chapterCopy('ai', 'AI', 'Gli agenti propongono, io rivedo.'),
      chapterCopy('percorso', 'Percorso', 'Da Ferrara, un passo alla volta.'),
      chapterCopy('contatti', 'Contatti', 'Parliamo del tuo progetto.'),
    ],
  },
}

export const BOARD_PROFILE_DRAFT = {
  collection: 'profile',
  revision: 1,
  savedAt: BOARD_SAVED_AT,
  fields: {},
  content: { titleLine1: 'Software', titleLine2: 'Engineer.' },
}

/**
 * The boards' phone fields are 40px; under a finger ours are 44px, as every
 * control is (the theme's touch rule). A select is a field too.
 */
export async function writeTouchFields(mockup: Page) {
  await mockup.addStyleTag({
    content: '.ph input.in, .ph select.in { min-height: 44px }',
  })
}
