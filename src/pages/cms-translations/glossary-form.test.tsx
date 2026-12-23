// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { type GlossaryDraft, GlossaryForm } from './glossary-form'

afterEach(cleanup)

const EMPTY: GlossaryDraft = {
  term: '',
  ruleKind: 'keep',
  en: '',
  fr: '',
  de: '',
}

test('what is typed is reported to whoever keeps the draft', () => {
  const onChange = vi.fn()
  render(<GlossaryForm draft={EMPTY} onChange={onChange} />)

  fireEvent.change(screen.getByLabelText(/Termine/), {
    target: { value: 'commit' },
  })

  expect(onChange).toHaveBeenCalledWith({ ...EMPTY, term: 'commit' })
})

test('only a translated term asks for its translations', () => {
  const { rerender } = render(<GlossaryForm draft={EMPTY} onChange={vi.fn()} />)
  expect(screen.queryByLabelText('EN')).toBeNull()

  rerender(
    <GlossaryForm
      draft={{ ...EMPTY, ruleKind: 'translate' }}
      onChange={vi.fn()}
    />,
  )

  expect(screen.getByLabelText('EN')).toBeDefined()
})
