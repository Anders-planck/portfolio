// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { PROJECT_ROWS } from '../../entities/project/project.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectsTable } from './projects-table'

vi.mock('convex/react', () => ({ useMutation: () => vi.fn() }))
afterEach(cleanup)

test('a row shows order, title link, kind, status, checks and languages', async () => {
  renderAtPath(
    <ProjectsTable rows={PROJECT_ROWS} allRows={PROJECT_ROWS} />,
    '/cms/progetti',
  )

  expect(
    (await screen.findByRole('link', { name: 'SDK e-receipts' })).getAttribute(
      'href',
    ),
  ).toBe('/cms/progetti/sdk')
  expect(screen.getByText('01')).toBeDefined()
  expect(screen.getByText('Open source')).toBeDefined()
  expect(screen.getByText('IT · EN')).toBeDefined()
  expect(screen.getByText('Nessun problema')).toBeDefined()
})

test('a reserved project that changed and has a blocking check says so', async () => {
  renderAtPath(
    <ProjectsTable rows={PROJECT_ROWS} allRows={PROJECT_ROWS} />,
    '/cms/progetti',
  )

  expect(await screen.findByText('Modificato · Riservato')).toBeDefined()
  expect(screen.getByText('1 da correggere')).toBeDefined()
})
