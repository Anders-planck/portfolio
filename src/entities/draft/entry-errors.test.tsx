// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { FieldErrorScope, useFieldInError, useHeldField } from './entry-errors'

afterEach(cleanup)

function Field({ label }: { label: string }) {
  useHeldField(label, true)
  return null
}

function Status({ name }: { name: string }) {
  return (
    <p>
      {name}: {useFieldInError() ?? 'nessuno'}
    </p>
  )
}

test('a field outside a scope counts for the page, not inside the scope', () => {
  render(
    <>
      <Field label="Email" />
      <Status name="Pagina" />
      <FieldErrorScope value="milestone">
        <Status name="Tappa" />
      </FieldErrorScope>
    </>,
  )
  expect(screen.getByText(/^Pagina/).textContent).toBe('Pagina: Email')
  expect(screen.getByText(/^Tappa/).textContent).toBe('Tappa: nessuno')
})

test('a field inside a scope counts for that scope', () => {
  render(
    <FieldErrorScope value="milestone">
      <Field label="Anno di inizio" />
      <Status name="Tappa" />
    </FieldErrorScope>,
  )
  expect(screen.getByText(/^Tappa/).textContent).toBe('Tappa: Anno di inizio')
})
