// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { type FieldChange, FieldChanges } from './field-changes'

afterEach(cleanup)

const CHANGES: FieldChange[] = [
  { field: 'subtitle', locale: 'it', before: 'Ciao', after: 'Salve' },
  { field: 'name', locale: null, before: null, after: 'Anders' },
]

test('each change shows its field, its locale and the text before and after', () => {
  render(<FieldChanges changes={CHANGES} />)

  expect(screen.getByText('subtitle · IT')).toBeDefined()
  expect(screen.getByText('Ciao')).toBeDefined()
  expect(screen.getByText('Salve')).toBeDefined()
  expect(screen.getByText('name · Tutte le lingue')).toBeDefined()
})

test('a field that was not written before says so', () => {
  render(<FieldChanges changes={CHANGES} />)

  expect(screen.getAllByText('non scritto')).toHaveLength(1)
})

test('without changes the table says there is no difference', () => {
  render(<FieldChanges changes={[]} />)

  expect(screen.getByText('Nessuna differenza.')).toBeDefined()
})
