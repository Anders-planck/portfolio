// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsPageHeader } from './cms-page-header'
import { CmsEmpty, CmsLoading } from './cms-states'
import { CmsToneIcon } from './cms-tone-icon'

afterEach(cleanup)

test('the loading rows say that the CMS is loading', () => {
  render(<CmsLoading />)

  expect(screen.getByRole('status').textContent).toBe('Caricamento del CMS…')
})

test('an empty list says why and offers the next step', () => {
  render(
    <CmsEmpty
      title="Ancora nessun progetto"
      description="Il primo compare qui."
      action={<button>Nuovo progetto</button>}
    />,
  )

  expect(screen.getByText('Ancora nessun progetto')).toBeDefined()
  expect(screen.getByText('Il primo compare qui.')).toBeDefined()
  expect(screen.getByRole('button', { name: 'Nuovo progetto' })).toBeDefined()
})

test('a screen’s header holds its only first-level heading and actions', () => {
  render(
    <CmsPageHeader
      title="Progetti"
      description="L’ordine della galleria."
      actions={<button>Nuovo progetto</button>}
    />,
  )

  expect(
    screen.getByRole('heading', { level: 1, name: 'Progetti' }),
  ).toBeDefined()
  expect(screen.getByText('L’ordine della galleria.')).toBeDefined()
})

test('the icon of a problem is decoration: the row’s text says it', () => {
  const { container } = render(<CmsToneIcon tone="block" />)

  expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe(
    'true',
  )
})
