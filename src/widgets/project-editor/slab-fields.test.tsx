// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  PROJECT_CONTENT,
  PROJECT_FIELDS,
} from '../../entities/project/project.fixture'
import { SlabFields } from './slab-fields'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** happy-dom does not resolve the tokens: the slab's colours are given. */
function renderOnColours(color: string, backgroundColor: string) {
  const computed = window.getComputedStyle.bind(window)
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element) =>
    element.getAttribute('aria-label') === 'Così appare la lastra'
      ? ({ color, backgroundColor } as CSSStyleDeclaration)
      : computed(element),
  )
  render(
    <SlabFields
      fields={PROJECT_FIELDS}
      content={PROJECT_CONTENT}
      onFieldsChange={vi.fn()}
      onContentChange={vi.fn()}
      aiShare={null}
      metricChoices={[]}
    />,
  )
}

test('a slab whose text reads well says so', () => {
  renderOnColours('rgb(0, 0, 0)', 'rgb(255, 255, 255)')
  expect(screen.getByText('Contrasto ok.').parentElement?.textContent).toBe(
    'Contrasto ok. Il testo si legge bene.',
  )
})

test('a slab whose text is below AA warns', () => {
  renderOnColours('rgb(150, 150, 150)', 'rgb(185, 215, 255)')
  expect(screen.getByText('Contrasto basso.').parentElement?.textContent).toBe(
    'Contrasto basso. Il testo si legge a fatica: scegli un altro colore.',
  )
  expect(screen.queryByText('Contrasto ok.')).toBeNull()
})

test('a slab whose colours cannot be measured claims nothing', () => {
  renderOnColours('', '')
  expect(screen.queryByText(/Contrasto/)).toBeNull()
})
