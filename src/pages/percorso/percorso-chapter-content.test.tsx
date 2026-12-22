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
  PercorsoYear,
} from './percorso-chapter-content'

afterEach(cleanup)

test('the opening shows the lead and each stat, a missing metric as n/d', async () => {
  renderAtPath(
    <PercorsoOpeningContent percorso={READY_PERCORSO} locale="it" />,
    '/',
  )

  expect(
    await screen.findByText('Ogni tappa è una faccia del blocco.'),
  ).toBeDefined()
  // The Block's sentence is the site's own, and only the immersive layout has it.
  expect(
    screen
      .getByText(/Scorri: ogni tappa è una faccia del blocco\./)
      .className.split(' '),
  ).toEqual(expect.arrayContaining(['hidden', 'immersive:inline']))
  expect(screen.getByText('Download/anno')).toBeDefined()
  expect(screen.getByText('8.489')).toBeDefined()
  expect(screen.getByText('Lingue')).toBeDefined()
  expect(screen.getByText('n/d')).toBeDefined()
})

test('a step shows its line, bullets and tags', async () => {
  renderAtPath(
    <PercorsoMilestoneContent
      milestone={createPercorsoMilestone('madisoft', 1, 2026)}
    />,
    '/',
  )

  expect(await screen.findByText('Nota madisoft')).toBeDefined()
  expect(screen.getByText('Punto madisoft')).toBeDefined()
  expect(screen.getByText('TypeScript')).toBeDefined()
})

test('the year numeral is decoration, hidden from assistive technology', async () => {
  renderAtPath(<PercorsoYear year={2020} />, '/')

  const numeral = await screen.findByText('2020')
  expect(numeral.closest('[aria-hidden="true"]')).not.toBeNull()
})

test('the close lists the skills and languages and links to the work in the locale', async () => {
  renderAtPath(
    <PercorsoClosingContent percorso={READY_PERCORSO} locale="en" />,
    '/en',
  )

  expect(await screen.findByText('React, TypeScript')).toBeDefined()
  expect(screen.getByText('Laravel')).toBeDefined()
  expect(
    screen.getByText('Francese madrelingua · italiano · inglese'),
  ).toBeDefined()
  expect(
    screen.getByRole('link', { name: 'See the work →' }).getAttribute('href'),
  ).toBe('/en/lavori')
})
