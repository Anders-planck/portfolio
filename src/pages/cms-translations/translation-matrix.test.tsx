// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { TranslationMatrix } from './translation-matrix'
import { OVERVIEW } from './translations.fixture'

afterEach(cleanup)

test('every locale cell says what is missing, stale or reviewed', () => {
  render(
    <TranslationMatrix
      overview={OVERVIEW}
      selected={null}
      onSelect={vi.fn()}
    />,
  )

  expect(screen.getByText('Progetto · Bussola')).toBeDefined()
  expect(screen.getByRole('button', { name: /EN: manca/ })).toBeDefined()
  expect(screen.getByRole('button', { name: /FR: mancano 1/ })).toBeDefined()
  expect(
    screen.getByRole('button', { name: /DE: da aggiornare · 1/ }),
  ).toBeDefined()
})

test('a cell opens its document in its language', () => {
  const onSelect = vi.fn()
  render(
    <TranslationMatrix
      overview={OVERVIEW}
      selected={null}
      onSelect={onSelect}
    />,
  )

  fireEvent.click(screen.getByRole('button', { name: /FR: mancano 1/ }))

  expect(onSelect).toHaveBeenCalledWith({
    document: { collection: 'project', key: 'bussola' },
    locale: 'fr',
  })
})

test('with nothing written in Italian the matrix says so', () => {
  render(<TranslationMatrix overview={[]} selected={null} onSelect={vi.fn()} />)

  expect(screen.getByText(/Nessun contenuto da tradurre/)).toBeDefined()
})
