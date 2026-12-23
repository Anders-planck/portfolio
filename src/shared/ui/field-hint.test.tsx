// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { FieldHint } from './field-hint'

afterEach(cleanup)

test('the help under a field describes it', () => {
  render(
    <FieldHint hint="Vuoto: l’occhiello">
      {(hintId) => <input aria-describedby={hintId} />}
    </FieldHint>,
  )

  expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe(
    screen.getByText('Vuoto: l’occhiello').id,
  )
})
