import { useState } from 'react'

/**
 * A stable id for each row of a list being edited. Rows have no id in the
 * saved list, so each gets one here: a row keeps its inputs (and their
 * focus) while the rows around it come and go. The list changes only through
 * its editor; the CMS remounts the editor when the draft or the locale
 * changes, which draws fresh ids.
 */
export function useListRowIds(initialCount: number) {
  const [rowIds, setRowIds] = useState(() =>
    Array.from({ length: initialCount }, () => crypto.randomUUID()),
  )
  return {
    rowIds,
    addRowId: () => {
      setRowIds((current) => [...current, crypto.randomUUID()])
    },
    removeRowId: (rowIndex: number) => {
      setRowIds((current) => current.filter((_, at) => at !== rowIndex))
    },
  }
}
