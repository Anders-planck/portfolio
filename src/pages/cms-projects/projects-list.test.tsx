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
    <ProjectsList rows={PROJECT_ROWS} openKey={null} onOpen={onOpen} />,
    '/cms/progetti',
  )

  expect(
    await screen.findByText('Open source · 12.000 download/anno'),
  ).toBeDefined()
  expect(
    screen.getByText('Lavoro · 1 da correggere · Nessun numero'),
  ).toBeDefined()
  expect(screen.getByText('01')).toBeDefined()
  expect(screen.getByText('IT · EN')).toBeDefined()
  expect(screen.getByText('Modificato · Riservato')).toBeDefined()

  fireEvent.click(screen.getByRole('button', { name: /Gestionale/ }))
  expect(onOpen).toHaveBeenCalledWith('madisoft')
})

// A deleted project leaves a gap; the editor and the slab keep their numbers.
test('the number of a row is the order of the project, as in its editor', async () => {
  const [first] = PROJECT_ROWS
  if (first === undefined) {
    throw new Error('fixture row missing')
  }
  const rows = [{ ...first, order: 4 }]
  renderAtPath(
    <ProjectsList rows={rows} openKey={null} onOpen={vi.fn()} />,
    '/cms/progetti',
  )

  expect(await screen.findByText('04')).toBeDefined()
})
