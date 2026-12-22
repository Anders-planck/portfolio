// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsStatesPage } from './cms-states-page'

afterEach(cleanup)

test('shows every shared state under its heading', () => {
  render(<CmsStatesPage />)

  expect(
    screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent),
  ).toEqual([
    'Salvataggio, accanto al titolo',
    'Dopo «Pubblica», sotto il titolo',
    'Anteprima',
    'Assistente AI',
    'Caricamento e lettura',
    'Elenco vuoto',
  ])
  // Astryx keeps an empty live region of its own.
  expect(
    screen.getAllByRole('alert').filter((alert) => alert.textContent !== ''),
  ).toHaveLength(4)
})
