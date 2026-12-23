// @vitest-environment happy-dom
import { TextInput } from '@astryxdesign/core/TextInput'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { FieldHint } from './field-hint'

afterEach(cleanup)

test('the hint under a field describes it', () => {
  render(
    <FieldHint hint="Vuoto: ruolo e azienda">
      {(hintId) => (
        <TextInput
          label="Titolo"
          value=""
          aria-describedby={hintId}
          onChange={() => undefined}
        />
      )}
    </FieldHint>,
  )

  const describedBy = screen
    .getByRole('textbox', { name: 'Titolo' })
    .getAttribute('aria-describedby')
  expect(
    document.getElementById(describedBy?.split(' ')[0] ?? '')?.textContent,
  ).toBe('Vuoto: ruolo e azienda')
})
