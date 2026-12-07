// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { expect, test } from 'vitest'

import { useListRowIds } from './use-list-row-ids'

test('starts with one id per row, all different', () => {
  const { result } = renderHook(() => useListRowIds(3))

  expect(result.current.rowIds).toHaveLength(3)
  expect(new Set(result.current.rowIds).size).toBe(3)
})

test('adding a row adds an id and removing one keeps the others as they were', () => {
  const { result } = renderHook(() => useListRowIds(2))
  const [first, second] = result.current.rowIds

  act(() => {
    result.current.addRowId()
  })
  expect(result.current.rowIds).toHaveLength(3)

  act(() => {
    result.current.removeRowId(0)
  })
  expect(result.current.rowIds[0]).toBe(second)
  expect(result.current.rowIds).not.toContain(first)
})
