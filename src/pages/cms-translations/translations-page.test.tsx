// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { OVERVIEW } from './translations.fixture'
import { TranslationsPage } from './translations-page'

afterEach(cleanup)

function renderPage(glossaryCount: number | undefined) {
  const onOpenGlossary = vi.fn()
  render(
    <TranslationsPage
      overview={OVERVIEW}
      selected={null}
      onSelect={vi.fn()}
      glossaryCount={glossaryCount}
      isGlossaryOpen={false}
      onOpenGlossary={onOpenGlossary}
      panel={<p>pannello</p>}
    />,
  )
  return onOpenGlossary
}

test('the page names the states and shows the panel it is given', () => {
  renderPage(2)

  expect(screen.getByRole('heading', { name: 'Traduzioni' })).toBeDefined()
  const legend = screen.getByRole('list', { name: 'Stati di una traduzione' })
  expect(legend.textContent).toBe('RivistaDa rivedereDa aggiornareManca')
  expect(screen.getByText('pannello')).toBeDefined()
})

test('the glossary row counts its terms and opens the glossary', () => {
  const onOpenGlossary = renderPage(1)

  fireEvent.click(screen.getByRole('button', { name: /Glossario del sito/ }))

  expect(screen.getByText('1 termine')).toBeDefined()
  expect(onOpenGlossary).toHaveBeenCalled()
})

test('a glossary that cannot be read says so and leaves the matrix', () => {
  render(
    <TranslationsPage
      overview={OVERVIEW}
      selected={null}
      onSelect={vi.fn()}
      glossaryCount={undefined}
      hasGlossaryFailed
      isGlossaryOpen={false}
      onOpenGlossary={vi.fn()}
      panel={null}
    />,
  )

  expect(screen.getByText(/Non riesco a leggere il glossario/)).toBeDefined()
  expect(screen.getByRole('table')).toBeDefined()
})
