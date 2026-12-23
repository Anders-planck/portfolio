// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { SourceText, TargetText } from './field-texts'

afterEach(cleanup)

test('the Italian says it is the original, in Italian', () => {
  render(<SourceText text="Ciao" />)

  expect(screen.getByText('Italiano · originale')).toBeDefined()
  expect(screen.getByText('Ciao').closest('[lang]')?.getAttribute('lang')).toBe(
    'it',
  )
})

test('the text of a language is named after it and reports typing', () => {
  const onType = vi.fn()
  const onLeave = vi.fn()
  render(
    <TargetText
      locale="fr"
      field="Titolo"
      draft=""
      rows={3}
      onType={onType}
      onLeave={onLeave}
    />,
  )
  const area = screen.getByRole('textbox', { name: 'Francese · Titolo' })

  fireEvent.change(area, { target: { value: 'Salut' } })
  fireEvent.blur(area)

  expect(area.getAttribute('lang')).toBe('fr')
  expect(onType.mock.calls[0]?.[0]).toBe('Salut')
  expect(onLeave).toHaveBeenCalled()
})
