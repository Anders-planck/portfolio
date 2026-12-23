// @vitest-environment happy-dom
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { PROJECT_ROWS } from '../../entities/project/project.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectsList } from './projects-list'

afterEach(cleanup)

test('a row shows order, title, kind, proof, checks, languages and status', async () => {
  const onOpen = vi.fn()
  renderAtPath(
    <ProjectsList
      rows={PROJECT_ROWS}
      allRows={PROJECT_ROWS}
      openKey={null}
      onOpen={onOpen}
    />,
    '/cms/progetti',
  )

  expect(
    await screen.findByText('Open source · 12.000 download/anno'),
  ).toBeDefined()
  expect(
    screen.getByText('Lavoro · Nessun numero · 1 da correggere'),
  ).toBeDefined()
  expect(screen.getByText('01')).toBeDefined()
  expect(screen.getByText('IT · EN')).toBeDefined()
  expect(screen.getByText('Modificato · Riservato')).toBeDefined()

  fireEvent.click(screen.getByRole('button', { name: /Gestionale/ }))
  expect(onOpen).toHaveBeenCalledWith('madisoft')
})
