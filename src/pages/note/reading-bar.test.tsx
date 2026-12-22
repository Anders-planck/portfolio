// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { ReadingBar } from './reading-bar'

afterEach(cleanup)

test('the line says how much of the note is read', () => {
  render(<ReadingBar label="Avanzamento" percent={40} />)

  const bar = screen.getByRole('progressbar', { name: 'Avanzamento' })
  expect(bar.getAttribute('aria-valuenow')).toBe('40')
})
