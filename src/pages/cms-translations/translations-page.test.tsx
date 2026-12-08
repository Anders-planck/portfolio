// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { OVERVIEW } from './translations.fixture'
import { TranslationsPage } from './translations-page'

afterEach(cleanup)

const TARGET = {
  document: { collection: 'project', key: 'bussola' },
  locale: 'en',
} as const

test('before a cell is chosen the page says how to start, beside the glossary', () => {
  render(
    <TranslationsPage
      overview={OVERVIEW}
      selected={null}
      onSelect={vi.fn()}
      editor={<p>editor</p>}
      glossary={<p>glossario</p>}
    />,
  )

  expect(screen.getByRole('heading', { name: 'Traduzioni' })).toBeDefined()
  expect(screen.getByText(/Scegli un contenuto e una lingua/)).toBeDefined()
  expect(screen.queryByText('editor')).toBeNull()
  expect(screen.getByText('glossario')).toBeDefined()
})

test('a chosen cell shows its document in place of the hint', () => {
  render(
    <TranslationsPage
      overview={OVERVIEW}
      selected={TARGET}
      onSelect={vi.fn()}
      editor={<p>editor</p>}
      glossary={null}
    />,
  )

  expect(screen.getByText('editor')).toBeDefined()
  expect(screen.queryByText(/Scegli un contenuto/)).toBeNull()
})
