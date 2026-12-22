// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { READY_PROJECT } from '../../entities/project/project.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectStage } from './project-stage'

afterEach(cleanup)

test('a missing project says it does not exist', async () => {
  renderAtPath(
    <ProjectStage project={{ status: 'missing' }} locale="it" />,
    '/lavori/nope',
  )

  expect(await screen.findByRole('heading', { level: 1 })).toBeDefined()
})

test('the chapters are the opening, problem, architecture, AI, limits and next', async () => {
  renderAtPath(
    <ProjectStage project={READY_PROJECT} locale="it" />,
    '/lavori/expo',
  )

  await screen.findByRole('heading', { level: 1, name: 'Expo Mutual TLS' })
  expect(
    screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent),
  ).toEqual([
    'Un certificato client, anche da React Native',
    'Come è fatto',
    "Dove c'è l'AI, e dove no",
    'Detto chiaro',
    'Ordini da QR',
  ])
})

test('the page is headed by "Lavori / title" in the breadcrumb', async () => {
  renderAtPath(
    <ProjectStage project={READY_PROJECT} locale="it" />,
    '/lavori/expo',
  )

  const trail = await screen.findByRole('navigation', {
    name: 'Percorso di navigazione',
  })
  expect(trail.textContent).toContain('Lavori')
  expect(trail.textContent).toContain('Expo Mutual TLS')
  expect(screen.getByText('03 / 09')).toBeDefined()
})

test('a project shown in a fallback locale says so in the reader’s words', async () => {
  renderAtPath(
    <ProjectStage
      project={{ ...READY_PROJECT, fallbackLocale: 'it' }}
      locale="fr"
    />,
    '/fr/lavori/expo',
  )

  expect(
    await screen.findByText(
      'Cette page n’est pas encore traduite : vous la lisez en Italiano.',
    ),
  ).toBeDefined()
})
