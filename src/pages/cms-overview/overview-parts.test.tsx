// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { OverviewAside } from './overview-aside'
import type { Overview } from './overview-page'
import { OverviewTiles } from './overview-tiles'

afterEach(cleanup)

const OVERVIEW: Overview = {
  lastRelease: { kind: 'none' },
  scheduled: { count: 0, nextAt: null },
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
