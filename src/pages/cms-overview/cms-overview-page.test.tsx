// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { type Overview, OverviewPage } from './overview-page'

afterEach(cleanup)

const EMPTY: Overview = {
  lastRelease: { kind: 'none' },
  scheduled: { count: 0, nextAt: null },
  drafts: { total: 0, newCount: 0, listed: [] },
  draftChecks: { blockCount: 0, warnCount: 0 },
  liveViolations: [],
  sources: { total: 0, failingCount: 0, expiredCount: 0, awaitingCount: 0 },
  ai: {
    isConfigured: false,
    budgetUsd: 10,
    spentUsd: 0,
    pendingCount: 0,
    requestCount: 0,
  },
}

test('a site with nothing published says so and what to do', () => {
  render(<OverviewPage overview={EMPTY} />)

  expect(
    screen.getByRole('heading', { level: 1, name: 'Panoramica' }),
  ).toBeDefined()
  expect(screen.getByText('Ancora niente online')).toBeDefined()
  expect(screen.getByText('Tutto pubblicato')).toBeDefined()
  expect(
    screen.getByText('Tutto il contenuto online rispetta le regole.'),
  ).toBeDefined()
  expect(screen.getByText('Non configurato')).toBeDefined()
})

test('drafts waiting are named, with a way to review them and what the checks say', () => {
  render(
    <OverviewPage
      overview={{
        ...EMPTY,
        lastRelease: {
          kind: 'release',
          releaseId: 'r1' as Id<'releases'>,
          at: Date.UTC(2026, 11, 2, 9, 0),
          note: 'Prima versione',
          isRollback: false,
        },
        drafts: {
          total: 2,
          newCount: 1,
          listed: [
            {
              collection: 'note',
              key: 'a',
              title: 'Una nota',
              isNew: true,
              blockingRule: null,
            },
            {
              collection: 'profile',
              key: 'main',
              title: 'Anders',
              isNew: false,
              blockingRule: null,
            },
          ],
        },
        draftChecks: { blockCount: 1, warnCount: 2 },
      }}
    />,
  )

  expect(screen.getByText('Prima versione')).toBeDefined()
  expect(
    screen.getByRole('link', { name: /Una nota.*Nota/ }).getAttribute('href'),
  ).toBe('/cms/note/a')
  expect(screen.getByText('Nuovo')).toBeDefined()
  expect(
    screen.getByRole('link', { name: /1 blocco.*e 2 avvisi/ }),
  ).toBeDefined()
  expect(
    screen
      .getByRole('link', { name: 'Rivedi e pubblica' })
      .getAttribute('href'),
  ).toBe('/cms/pubblica')
})

test('sources that need a look are counted and linked', () => {
  render(
    <OverviewPage
      overview={{
        ...EMPTY,
        sources: {
          total: 4,
          failingCount: 1,
          expiredCount: 1,
          awaitingCount: 0,
        },
      }}
    />,
  )

  expect(
    screen.getByRole('link', { name: /2 su 4.*2 da controllare/ }),
  ).toBeDefined()
  expect(screen.getByText(/1 in errore · 1 scadute/)).toBeDefined()
  expect(
    screen.getByRole('link', { name: 'Apri Fonti' }).getAttribute('href'),
  ).toBe('/cms/fonti')
})

test('the assistant shows its waiting proposals and the month’s spend', () => {
  render(
    <OverviewPage
      overview={{
        ...EMPTY,
        ai: {
          isConfigured: true,
          budgetUsd: 10,
          spentUsd: 0.5,
          pendingCount: 2,
          requestCount: 7,
        },
      }}
    />,
  )

  expect(
    screen.getByRole('link', { name: /Proposte AI.*2.*da rivedere/ }),
  ).toBeDefined()
  expect(screen.getByText('Proposte da rivedere')).toBeDefined()
  expect(
    screen.getByRole('progressbar', { name: 'Budget del mese usato' }),
  ).toBeDefined()
  expect(screen.getByText(/7 richieste/)).toBeDefined()
})
