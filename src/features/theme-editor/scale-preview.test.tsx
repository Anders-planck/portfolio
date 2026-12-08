// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { ScalePreview } from './scale-preview'

afterEach(cleanup)

test('one row per step, each with its size and what it is used for', () => {
  render(<ScalePreview basePx={16} ratio={1.25} />)

  expect(screen.getByText('5xl')).toBeDefined()
  expect(screen.getByText('3.815rem')).toBeDefined()
  expect(screen.getByText('Titoli dei capitoli')).toBeDefined()
  expect(screen.getByText('Etichette')).toBeDefined()
})

test('a sample takes its size from the theme, not from an inline style', () => {
  render(<ScalePreview basePx={16} ratio={1.25} />)

  expect(screen.getByText('Titoli di sezione').getAttribute('style')).toBeNull()
})

test('the note says the CMS keeps the Astryx default scale', () => {
  render(<ScalePreview basePx={16} ratio={1.25} />)

  expect(screen.getByText(/scala di default di Astryx/)).toBeDefined()
})
