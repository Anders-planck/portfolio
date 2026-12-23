// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { type LiveViolation, LiveViolations } from './live-violations'

afterEach(cleanup)

const VIOLATION: LiveViolation = {
  rule: 'reserved-term',
  severity: 'block',
  field: 'subtitle',
  locale: 'it',
  message: 'x',
  collection: 'profile',
  key: 'main',
  title: 'Anders Planck',
}

test('nothing failing shows nothing', () => {
  const { container } = render(<LiveViolations violations={[]} />)

  expect(container.textContent).toBe('')
})

test('live content that fails a rule says where, never which term', () => {
  render(<LiveViolations violations={[VIOLATION]} />)

  expect(
    screen.getByText('Online ora, ma non rispetta più le regole'),
  ).toBeDefined()
  expect(
    screen.getByText('Qui c’è un termine riservato: riscrivi il testo senza.'),
  ).toBeDefined()
  expect(
    screen.getByText('Profilo · Anders Planck · Sottotitolo · italiano'),
  ).toBeDefined()
})
