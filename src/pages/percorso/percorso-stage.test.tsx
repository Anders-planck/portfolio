// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { READY_PERCORSO } from '../../entities/percorso/percorso.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { PercorsoStage } from './percorso-stage'

afterEach(cleanup)

test('an unpublished Percorso says so as the page heading', async () => {
  renderAtPath(
    <PercorsoStage percorso={{ status: 'missing' }} locale="it" />,
    '/percorso',
  )

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Il percorso non è ancora pubblicato.',
    }),
  ).toBeDefined()
})

test('the opening, each step and the close are chapters in order', async () => {
  renderAtPath(
    <PercorsoStage percorso={READY_PERCORSO} locale="it" />,
    '/percorso',
  )

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Da Ferrara, un passo alla volta.',
    }),
  ).toBeDefined()
  expect(
    screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent),
  ).toEqual(['Ruolo unife', 'Ruolo madisoft', 'Cosa porto con me'])
})

test('a Percorso shown in a fallback locale says so in the reader’s words', async () => {
  renderAtPath(
    <PercorsoStage percorso={READY_PERCORSO} locale="fr" />,
    '/fr/percorso',
  )

  expect(
    await screen.findByText(
      'Cette page n’est pas encore traduite : vous la lisez en Italiano.',
    ),
  ).toBeDefined()
})
