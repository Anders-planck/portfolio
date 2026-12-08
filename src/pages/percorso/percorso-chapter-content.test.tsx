// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import {
  createPercorsoMilestone,
  READY_PERCORSO,
} from '../../entities/percorso/percorso.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import {
  PercorsoClosingContent,
  PercorsoMilestoneContent,
  PercorsoOpeningContent,
} from './percorso-chapter-content'

afterEach(cleanup)

test('the opening shows the lead and each stat, a missing metric as n/d', async () => {
  renderAtPath(<PercorsoOpeningContent percorso={READY_PERCORSO} />, '/')

  expect(
    await screen.findByText('Ogni tappa è una faccia del blocco.'),
  ).toBeDefined()
  expect(screen.getByText('Download/anno')).toBeDefined()
  expect(screen.getByText('8.489')).toBeDefined()
  expect(screen.getByText('Lingue')).toBeDefined()
  expect(screen.getByText('n/d')).toBeDefined()
})

test('a step shows its period, line, bullets and tags', async () => {
  renderAtPath(
    <PercorsoMilestoneContent
      milestone={createPercorsoMilestone('madisoft', 1, 2026)}
      locale="it"
    />,
    '/',
  )

  expect(await screen.findByText('Nota madisoft')).toBeDefined()
  expect(screen.getByText('2026 — oggi')).toBeDefined()
  expect(screen.getByText('Punto madisoft')).toBeDefined()
  expect(screen.getByText('TypeScript')).toBeDefined()
})

test('the year numeral is decoration, hidden from assistive technology', async () => {
  renderAtPath(
    <PercorsoMilestoneContent
      milestone={createPercorsoMilestone('unife', 3, 2020)}
      locale="it"
    />,
    '/',
  )

  const [numeral] = await screen.findAllByText('2020')
  expect(numeral?.getAttribute('aria-hidden')).toBe('true')
})

test('the close lists the skills and languages and links to the work in the locale', async () => {
  renderAtPath(
    <PercorsoClosingContent percorso={READY_PERCORSO} locale="en" />,
    '/en',
  )

  expect(await screen.findByText('React, TypeScript')).toBeDefined()
  expect(screen.getByText('Laravel')).toBeDefined()
  expect(
    screen.getByText('Languages: Francese madrelingua · italiano · inglese'),
  ).toBeDefined()
  expect(
    screen.getByRole('link', { name: 'See the work' }).getAttribute('href'),
  ).toBe('/en/lavori')
})
