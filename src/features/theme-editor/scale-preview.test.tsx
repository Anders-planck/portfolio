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

test('a sample is set in the size of its step', () => {
  render(<ScalePreview basePx={16} ratio={1.25} />)

  expect(screen.getByText('Titoli di sezione').style.fontSize).toBe('3.052rem')
})

test('the note says the CMS keeps the Astryx default scale', () => {
  render(<ScalePreview basePx={16} ratio={1.25} />)

  expect(screen.getByText(/scala di default di Astryx/)).toBeDefined()
})
