// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { expect, test } from 'vitest'

import { useFollowedDraft } from './use-followed-draft'

test('the form follows what is saved elsewhere, but not over what waits to be saved', () => {
  const first = { name: 'Anders', email: 'a@example.com' }
  const { result, rerender } = renderHook(
    ({ saved, isSaved }) => useFollowedDraft(saved, isSaved),
    { initialProps: { saved: first, isSaved: true } },
  )

  rerender({ saved: { ...first, email: 'b@example.com' }, isSaved: true })
  expect(result.current[0].email).toBe('b@example.com')

  act(() => {
    result.current[1]({ name: 'Typed' })
  })
  const elsewhere = { name: 'Other', email: 'c@example.com' }
  rerender({ saved: elsewhere, isSaved: false })
  expect(result.current[0]).toEqual({ name: 'Typed', email: 'b@example.com' })

  // Once through, what the server holds is what the form shows.
  rerender({ saved: elsewhere, isSaved: true })
  expect(result.current[0]).toEqual(elsewhere)
})
