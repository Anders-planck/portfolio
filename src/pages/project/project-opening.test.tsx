// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { READY_PROJECT } from '../../entities/project/project.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectOpening } from './project-opening'
import { PROJECT_PAGE_COPY } from './project-page-copy'

afterEach(cleanup)

function renderOpening(project = READY_PROJECT) {
  return renderAtPath(
    <ProjectOpening
      project={project}
      locale="it"
      copy={PROJECT_PAGE_COPY.it}
    />,
    '/lavori/expo',
  )
}

test('the opening names kind and stage, the subtitle and the place among the projects', async () => {
  renderOpening()

  expect(await screen.findByText(/Open source · In produzione/)).toBeDefined()
  expect(
    screen.getByText('Un modulo Expo con certificato client.'),
  ).toBeDefined()
  expect(screen.getByText('3 / 9')).toBeDefined()
})

test('a figure shows its value and when it was checked', async () => {
  renderOpening()

  expect(await screen.findByText('2.150')).toBeDefined()
  expect(screen.getByText(/verificato il/)).toBeDefined()
})

test('only the links the project has are shown', async () => {
  renderOpening()

  expect(
    (await screen.findByRole('link', { name: 'Repository' })).getAttribute(
      'href',
    ),
  ).toBe('https://github.com/example/expo-mtls')
  expect(screen.getByRole('link', { name: 'Pacchetto npm' })).toBeDefined()
  expect(screen.queryByRole('link', { name: 'Sito online' })).toBeNull()
})

test('a reserved project says it tells the method only', async () => {
  renderOpening({
    ...READY_PROJECT,
    isReserved: true,
    links: { repo: null, npm: null, live: null },
  })

  expect(await screen.findByText('Progetto riservato')).toBeDefined()
  expect(
    screen.queryByRole('navigation', { name: 'Link del progetto' }),
  ).toBeNull()
})
