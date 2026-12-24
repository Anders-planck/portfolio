import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

import { stubConvexQueriesByArgs } from './cms-content-stub'
import { openForBoard } from './visual/cms-board'

/** The boards' data of Fonti, Regole and Traduzioni, answered on the wire. */

export const SHELL_DATA = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
}

// Local time, so the screens read the same days in any zone.
export const TODAY = new Date(2026, 11, 22, 14, 32)
export const COUNTED_AT = new Date(2026, 10, 23, 12).getTime()
const OLD_COUNT_AT = new Date(2026, 8, 1, 12).getTime()

const OK = { kind: 'ok' }

function toNpm(key: string, label: string, display: string, name: string) {
  return {
    key,
    label,
    unit: 'download',
    format: 'count',
    source: { kind: 'npm', packageName: name, cadence: 'daily' },
    display,
    verifiedAt: COUNTED_AT,
    evidence: null,
    status: OK,
  }
}

function toCommits(
  label: string,
  display: string,
  repo: string,
  cadence: 'daily' | 'weekly',
) {
  return {
    key: `commits-${repo.replace('/', '-')}`,
    label,
    unit: 'commit',
    format: 'count',
    source: {
      kind: 'github-commits',
      repos: [repo],
      author: 'Anders-planck',
      needsToken: cadence === 'weekly',
      cadence,
    },
    display,
    verifiedAt: COUNTED_AT,
    evidence: null,
    status: OK,
  }
}

function toManual({
  key,
  label,
  unit,
  display,
  evidence,
  verifiedAt,
}: {
  key: string
  label: string
  unit: string
  display: string
  evidence: string
  verifiedAt: number
}) {
  return {
    key,
    label,
    unit,
    format: 'at-least',
    source: { kind: 'manual' },
    display,
    verifiedAt,
    evidence,
    status:
      verifiedAt === OLD_COUNT_AT ? { kind: 'expired', expiredAt: 1 } : OK,
  }
}

export const SOURCES = {
  metrics: [
    toNpm(
      'sdk-downloads',
      'SDK e-receipts',
      '9.987',
      '@a-cube-io/ereceipts-js-sdk',
    ),
    toNpm('expo-downloads', 'Expo Mutual TLS', '2.415', 'example/expo-mtls'),
    toCommits('SDK e-receipts', '157/157', 'example/sdk', 'daily'),
    toCommits('Expo Mutual TLS', '31/31', 'example/expo', 'daily'),
    toCommits('LECO', '1.072', 'example/leco', 'weekly'),
    toCommits('Ordini da QR', '183', 'example/orders', 'weekly'),
    toCommits('Bussola', '650', 'example/bussola', 'weekly'),
    toCommits('Comanda', '33', 'example/comanda', 'weekly'),
    toCommits('Parseur', '8', 'example/parseur', 'weekly'),
    toManual({
      key: 'madisoft-prs',
      label: 'Madisoft',
      unit: 'PR',
      display: '282',
      evidence: 'Ricerca',
      verifiedAt: COUNTED_AT,
    }),
    toManual({
      key: 'leco-test-files',
      label: 'LECO',
      unit: 'file di test',
      display: '750+',
      evidence: 'Conteggio',
      verifiedAt: OLD_COUNT_AT,
    }),
  ],
  largeNumberStyle: 'exact',
  isGithubTokenSet: false,
}

export const RULES = {
  checks: [
    { kind: 'always-on', key: 'metric-numbers' },
    { kind: 'always-on', key: 'placeholder' },
    { kind: 'always-on', key: 'reserved-terms' },
    { kind: 'always-on', key: 'unreviewed-ai' },
    toRule('project-ai-section', 'block'),
    toRule('alt-text', 'block'),
    toRule('translation-coverage', 'warn'),
    toRule('image-weight', 'warn'),
  ],
  reservedTermCount: 8,
}

export function toRule(
  key: string,
  severity: 'block' | 'warn',
  isEnabled = true,
) {
  return { kind: 'configurable', key, isEnabled, severity }
}

const tally = (states: {
  missing?: number
  toReview?: number
  stale?: number
  reviewed?: number
}) => {
  const all = { missing: 0, toReview: 0, stale: 0, reviewed: 0, ...states }
  return {
    total: all.missing + all.toReview + all.stale + all.reviewed,
    ...all,
  }
}

const CELLS = {
  ok: tally({ reviewed: 1 }),
  warn: tally({ toReview: 2 }),
  old: tally({ stale: 1 }),
  no: tally({ missing: 1 }),
}

/** `states` is one per locale, in the order en, fr, de. */
function toRow(
  collection: string,
  key: string,
  title: string | null,
  states: (keyof typeof CELLS)[],
) {
  return {
    collection,
    key,
    title,
    cells: ['en', 'fr', 'de'].map((locale, at) => ({
      locale,
      tally: CELLS[states[at] ?? 'no'],
    })),
  }
}

export const OVERVIEW = [
  toRow('profile', 'profile', null, ['warn', 'warn', 'no']),
  toRow('page', 'home', null, ['ok', 'no', 'no']),
  toRow('scene', 'scene', null, ['ok', 'old', 'old']),
  toRow('project', 'madisoft', 'Madisoft', ['ok', 'ok', 'ok']),
  toRow('project', 'sdk', 'SDK e-receipts', ['ok', 'no', 'no']),
  toRow('project', 'expo', 'Expo Mutual TLS', ['old', 'ok', 'no']),
  toRow('project', 'orders', 'Ordini da QR', ['no', 'no', 'no']),
  toRow('project', 'leco', 'LECO', ['ok', 'no', 'no']),
  toRow('note', 'review', 'Review agenti', ['warn', 'no', 'no']),
  toRow('milestone', 'degree', 'Triennale e magistrale', ['ok', 'ok', 'ok']),
  toRow('siteSettings', 'site', null, ['ok', 'ok', 'no']),
]

export const DOCUMENT = {
  status: 'ready',
  revision: 1,
  rows: [
    {
      field: 'title',
      source: 'Cosa cerco quando rivedo il codice di un agente',
      text: 'What I look for when I review an agent’s code',
      state: 'reviewed',
    },
    {
      field: 'summary',
      source:
        'Se nessuno controlla, l’agente sbaglia l’architettura: per una modifica piccola attraversa livelli che non dovrebbe toccare.',
      text: 'When nobody checks, the agent gets the architecture wrong: for a small change it crosses layers it should not touch.',
      state: 'to-review',
    },
  ],
}

/** The proposal the boards draw on the field still to review. */
export const SUGGESTION = {
  id: 'proposta',
  target: {
    kind: 'field',
    collection: 'note',
    key: 'review',
    field: 'summary',
    locale: 'en',
  },
  mode: 'translate',
  status: 'ready',
  before: DOCUMENT.rows[1]?.text ?? '',
  after:
    'When nobody checks, the agent breaks the architecture: a small change crosses layers it should never touch.',
  rationale: 'Più vicina al tono dell’originale. Nessun numero aggiunto.',
  model: 'claude-sonnet-5-5',
  estimatedCostUsd: 0.002,
  createdAt: 0,
}

/** What the board's form says. */
export const GLOSSARY_FORM = [
  ['Termine', 'lastra'],
  ['EN', 'slab'],
  ['FR', 'plaque'],
  ['DE', 'Platte'],
] as const

const toTerm = (term: string) => ({ term, rule: { kind: 'keep' } })

export const GLOSSARY = [
  toTerm('diff'),
  toTerm('worktree'),
  toTerm('commit, PR'),
  {
    term: 'lastra',
    rule: { kind: 'translate', en: 'slab', fr: 'plaque', de: 'Platte' },
  },
]

export async function openScreen(
  page: Page,
  board: string,
  path: string,
  queries: Record<string, unknown>,
) {
  await page.clock.setFixedTime(TODAY)
  await stubConvexQueriesByArgs(page, { ...SHELL_DATA, ...queries })
  await openForBoard(page, board, path)
  await expect(page.getByText(/in bozza/).first()).toBeVisible()
}
