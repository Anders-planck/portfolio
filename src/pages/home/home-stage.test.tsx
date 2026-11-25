// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { READY_HOME } from '../../entities/home/home.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { HomeStage } from './home-stage'

afterEach(cleanup)

test('an unpublished Home says so', async () => {
  renderAtPath(<HomeStage home={{ status: 'missing' }} locale="it" />, '/')

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'La home non è ancora pubblicata.',
    }),
  ).toBeDefined()
})

test('a Home shown in a fallback locale says so in the reader’s words', async () => {
  renderAtPath(<HomeStage home={READY_HOME} locale="fr" />, '/fr')

  expect(
    await screen.findByText(
      'Cette page n’est pas encore traduite : vous la lisez en Italiano.',
    ),
  ).toBeDefined()
})

test('the Block shows the four faces of the scene', async () => {
  renderAtPath(<HomeStage home={READY_HOME} locale="it" />, '/')

  for (const label of ['Frontend', 'Backend', 'Mobile nativo']) {
    expect((await screen.findAllByText(label)).length).toBeGreaterThan(0)
  }
})

test('a scene without four faces leaves Home unpublished', async () => {
  renderAtPath(
    <HomeStage home={{ ...READY_HOME, faces: [] }} locale="it" />,
    '/',
  )

  expect(
    await screen.findByText('La home non è ancora pubblicata.'),
  ).toBeDefined()
})
