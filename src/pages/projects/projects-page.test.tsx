// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, expect, test } from 'vitest'

import { PROJECT_CARDS } from '../../entities/project/project.fixture'
import { projectCardsQueryOptions } from '../../entities/project/project-query-options'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectsPage } from './projects-page'

afterEach(cleanup)

// happy-dom rejects the `finished` promise of the animations a
// SegmentedControl cancels on unmount; without Web Animations it does not
// animate.
const animate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
beforeAll(() => {
  Object.defineProperty(Element.prototype, 'animate', {
    value: undefined,
    configurable: true,
  })
})
afterAll(() => {
  if (animate !== undefined) {
    Object.defineProperty(Element.prototype, 'animate', animate)
  }
})

function renderPage(cards = PROJECT_CARDS) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectCardsQueryOptions('it').queryKey, cards)
  return renderAtPath(<ProjectsPage />, '/lavori', queryClient)
}

test('Lavori heads the page and lists every shown project as a slab', async () => {
  renderPage()

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Lavori' }),
  ).toBeDefined()
  expect(
    screen.getAllByRole('link', { name: /e-receipts|Ordini/ }),
  ).toHaveLength(2)
})

test('the filter keeps only the slabs of a kind', async () => {
  renderPage()

  fireEvent.click(await screen.findByRole('radio', { name: 'Cliente reale' }))

  expect(screen.getAllByRole('link')).toHaveLength(1)
  expect(screen.getByRole('link', { name: /Ordini da QR/ })).toBeDefined()
})

test('a single kind offers no filter', async () => {
  renderPage(PROJECT_CARDS.slice(0, 1))

  await screen.findByRole('heading', { level: 1, name: 'Lavori' })
  expect(screen.queryByRole('radio')).toBeNull()
})
