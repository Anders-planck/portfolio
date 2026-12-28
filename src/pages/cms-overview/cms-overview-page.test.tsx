// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { type Overview, OverviewPage } from './overview-page'

afterEach(cleanup)

const EMPTY: Overview = {
  lastRelease: { kind: 'none' },
  scheduled: { count: 0, nextAt: null },
  failedSchedules: [],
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
  expect(screen.getByText('1 in errore · 1 scaduta')).toBeDefined()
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

test('a first publication already scheduled is said while nothing is online', () => {
  render(
    <OverviewPage
      overview={{
        ...EMPTY,
        scheduled: { count: 1, nextAt: Date.UTC(2026, 11, 24, 9, 0) },
      }}
    />,
  )

  expect(screen.getByText('Ancora niente online')).toBeDefined()
  expect(
    screen.getByText(/1 programmata · la prossima il 24 dic/),
  ).toBeDefined()
})

test('warnings with nothing blocking are counted as warnings', () => {
  render(
    <OverviewPage
      overview={{ ...EMPTY, draftChecks: { blockCount: 0, warnCount: 2 } }}
    />,
  )

  expect(screen.getByRole('link', { name: /Controlli/ }).textContent).toBe(
    'Controlli2 avvisinessun blocco',
  )
  expect(screen.getByText('2 avvisi').className).toContain('text-warning')
})

test('one document to publish is said in the singular', () => {
  render(
    <OverviewPage
      overview={{ ...EMPTY, drafts: { total: 1, newCount: 1, listed: [] } }}
    />,
  )

  expect(screen.getByText('documento · 1 mai pubblicato')).toBeDefined()
})

test('a problem online is named by its rule, with the document and the language, and what happens next', () => {
  render(
    <OverviewPage
      overview={{
        ...EMPTY,
        liveViolations: [
          {
            collection: 'project',
            key: 'expo',
            title: 'Expo Mutual TLS',
            field: 'summary',
            locale: 'de',
            rule: 'translation-coverage',
            severity: 'warn',
            message: '',
            sourceLabel: null,
          },
        ],
      }}
    />,
  )

  expect(screen.getByText('Traduzioni mancanti')).toBeDefined()
  expect(screen.getByText('Expo Mutual TLS · tedesco')).toBeDefined()
  expect(screen.getByText(/Correggili in bozza/)).toBeDefined()
  expect(screen.getByText('Avviso')).toBeDefined()
  expect(
    screen.getByRole('link', { name: 'Apri Expo Mutual TLS' }).textContent,
  ).toBe('Apri')
})

const NO_VALUE = {
  field: 'subtitle',
  rule: 'metric-without-value',
  severity: 'block',
  message: '',
  metricKey: 'leco-users',
  sourceLabel: 'LECO · utenti attivi',
} as const

test('a source with no value is one row, however many documents and languages cite it, and opens Fonti', () => {
  render(
    <OverviewPage
      overview={{
        ...EMPTY,
        liveViolations: [
          {
            ...NO_VALUE,
            collection: 'project',
            key: 'leco',
            title: 'LECO',
            locale: 'it',
          },
          {
            ...NO_VALUE,
            collection: 'project',
            key: 'leco',
            title: 'LECO',
            locale: 'en',
          },
          {
            ...NO_VALUE,
            collection: 'project',
            key: 'leco',
            title: 'LECO',
            locale: 'de',
          },
          {
            ...NO_VALUE,
            collection: 'profile',
            key: 'main',
            title: 'Profilo',
            locale: 'it',
          },
        ],
      }}
    />,
  )

  expect(screen.getAllByText('Fonte senza valore')).toHaveLength(1)
  expect(screen.getByText('LECO · utenti attivi')).toBeDefined()
  expect(screen.getByText('Blocca la pubblicazione')).toBeDefined()
  expect(
    screen
      .getByRole('link', { name: 'Apri LECO · utenti attivi' })
      .getAttribute('href'),
  ).toBe('/cms/fonti')
})

test('a missing translation is one row per document and language, whatever its empty fields', () => {
  const missing = {
    collection: 'project',
    key: 'expo',
    title: 'Expo Mutual TLS',
    locale: 'de',
    rule: 'translation-coverage',
    severity: 'block',
    message: '',
    sourceLabel: null,
  } as const
  render(
    <OverviewPage
      overview={{
        ...EMPTY,
        liveViolations: [
          { ...missing, field: 'title' },
          { ...missing, field: 'summary' },
          { ...missing, field: 'title', locale: 'en' },
        ],
      }}
    />,
  )

  expect(
    screen.getAllByText(/^Expo Mutual TLS · /).map((line) => line.textContent),
  ).toEqual(['Expo Mutual TLS · tedesco', 'Expo Mutual TLS · inglese'])
  expect(
    screen.getAllByRole('link', { name: 'Apri Expo Mutual TLS' }),
  ).toHaveLength(2)
})

test('a scheduled release that failed is said first, with the way to its row in Pubblica', () => {
  render(
    <OverviewPage
      overview={{
        ...EMPTY,
        failedSchedules: [
          {
            releaseId: 'r9' as Id<'releases'>,
            at: new Date(2026, 11, 22, 9, 0).getTime(),
            failure: 'rules',
            documents: [
              {
                collection: 'note',
                key: 'review-agenti',
                title: 'Review agenti',
              },
            ],
          },
        ],
      }}
    />,
  )

  expect(
    screen.getByRole('heading', { name: 'Non è andata online' }),
  ).toBeDefined()
  expect(screen.getByText('Review agenti')).toBeDefined()
  expect(
    screen.getByText(
      'Nota · programmata per 22 dic 2026, 09:00, bloccata dai controlli',
    ),
  ).toBeDefined()
  expect(
    screen.getByRole('link', { name: 'Apri Pubblica' }).getAttribute('href'),
  ).toBe('/cms/pubblica#release-r9')
})

test('with no failed release the section is not there', () => {
  render(<OverviewPage overview={EMPTY} />)

  expect(screen.queryByText('Non è andata online')).toBeNull()
})
