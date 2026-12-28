// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { FailedSchedules } from './failed-schedules'
import { OverviewAside } from './overview-aside'
import type { Overview } from './overview-page'
import { OverviewTiles } from './overview-tiles'

afterEach(cleanup)

const OVERVIEW: Overview = {
  lastRelease: { kind: 'none' },
  scheduled: { count: 0, nextAt: null },
  failedSchedules: [],
  drafts: { total: 3, newCount: 0, listed: [] },
  draftChecks: { blockCount: 1, warnCount: 0 },
  liveViolations: [],
  sources: { total: 9, failingCount: 1, expiredCount: 2, awaitingCount: 0 },
  ai: {
    isConfigured: true,
    budgetUsd: 10,
    spentUsd: 1,
    pendingCount: 2,
    requestCount: 4,
  },
}

test('each of the four figures leads to its screen', () => {
  render(<OverviewTiles overview={OVERVIEW} />)

  expect(
    screen.getAllByRole('link').map((link) => link.getAttribute('href')),
  ).toEqual(['/cms/pubblica', '/cms/regole', '/cms/fonti', '/cms/traduzioni'])
})

test('the cards say the sources to check, without the zeros', () => {
  render(<OverviewAside overview={OVERVIEW} />)

  expect(screen.getByText('3 da controllare')).toBeDefined()
  expect(screen.getByText('1 in errore · 2 scadute')).toBeDefined()
  expect(screen.getByRole('progressbar')).toBeDefined()
})

test('one request and one scheduled release are singular', () => {
  const { ai, lastRelease } = CMS_AUDIT_MESSAGES.overview

  expect(ai.month('1')).toBe('Questo mese · 1 richiesta')
  expect(ai.month('3')).toBe('Questo mese · 3 richieste')
  expect(lastRelease.scheduled('2', 'oggi')).toBe(
    '2 programmate · la prossima il oggi',
  )
})

const FAILED = {
  releaseId: 'r1' as Id<'releases'>,
  at: new Date(2026, 11, 22, 9, 0).getTime(),
  failure: 'trash',
} as const

test('a failed release names every document it carried, and a kind only when they share it', () => {
  render(
    <FailedSchedules
      releases={[
        {
          ...FAILED,
          documents: [
            { collection: 'note', key: 'uno', title: 'Una nota' },
            { collection: 'project', key: 'expo', title: 'Expo Mutual TLS' },
          ],
        },
        {
          ...FAILED,
          releaseId: 'r2' as Id<'releases'>,
          documents: [
            { collection: 'scene', key: 'main', title: 'Scena 3D' },
            { collection: 'appearance', key: 'main', title: 'Tema' },
          ],
        },
      ]}
    />,
  )

  expect(screen.getByText('Una nota, Expo Mutual TLS')).toBeDefined()
  expect(screen.getByText('Scena 3D, Tema')).toBeDefined()
  // A note and a project: no kind. The scene and the theme are both «Sito».
  expect(
    screen
      .getAllByText(
        /programmata per 22 dic 2026, 09:00, un file era nel Cestino$/,
      )
      .map((line) => line.textContent),
  ).toEqual([
    'programmata per 22 dic 2026, 09:00, un file era nel Cestino',
    'Sito · programmata per 22 dic 2026, 09:00, un file era nel Cestino',
  ])
})

test('a failed release of files only is a publish', () => {
  render(<FailedSchedules releases={[{ ...FAILED, documents: [] }]} />)

  expect(screen.getByText('Pubblicazione')).toBeDefined()
  expect(
    screen.getByText(
      'programmata per 22 dic 2026, 09:00, un file era nel Cestino',
    ),
  ).toBeDefined()
})
