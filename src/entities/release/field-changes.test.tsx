// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { type FieldChange, FieldChanges } from './field-changes'

afterEach(cleanup)

const CHANGES: FieldChange[] = [
  { field: 'subtitle', locale: 'it', before: 'Ciao', after: 'Salve' },
  { field: 'name', locale: null, before: null, after: 'Anders' },
]

test('each change shows its field, its locale and the text before and after', () => {
  render(<FieldChanges changes={CHANGES} />)

  expect(screen.getByText('Sottotitolo')).toBeDefined()
  expect(screen.getByText('italiano')).toBeDefined()
  expect(screen.getByText('Ciao')).toBeDefined()
  expect(screen.getByText('Salve')).toBeDefined()
  expect(screen.getByText('tutte le lingue')).toBeDefined()
})

test('a field that was not written before says so', () => {
  render(<FieldChanges changes={CHANGES} />)

  expect(screen.getAllByText('non scritto')).toHaveLength(1)
})

test('without changes it says there is no difference', () => {
  render(<FieldChanges changes={[]} />)

  expect(screen.getByText('Nessuna differenza.')).toBeDefined()
})

test('a long list opens with two fields and shows the others when asked', () => {
  render(
    <FieldChanges
      changes={['title', 'subtitle', 'body', 'slug'].map((field) => ({
        field,
        locale: 'en',
        before: null,
        after: field,
      }))}
    />,
  )

  expect(screen.queryByText('body')).toBeNull()
  fireEvent.click(
    screen.getByRole('button', { name: 'Mostra gli altri 2 campi' }),
  )
  expect(screen.getByText('body')).toBeDefined()
})
