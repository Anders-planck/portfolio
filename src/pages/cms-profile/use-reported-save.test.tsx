// @vitest-environment happy-dom
import { act, cleanup, render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { afterEach, expect, test } from 'vitest'

import { useEntryError } from '../../entities/draft/entry-errors'
import { useDraftAutosave } from '../../entities/draft/use-draft-autosave'
import {
  type SaveReport,
  useReportedSave,
  useReportSave,
} from './use-reported-save'

afterEach(cleanup)

let renders = 0

const save = () => Promise.resolve({ savedAt: 1 })
const merge = (_: string | null, edit: string) => edit

function Editor({ report }: { report: SaveReport }) {
  renders += 1
  // Ends a loop that would never let the test finish.
  if (renders > 50) {
    throw new Error('rendering without end')
  }
  const onEntryError = useEntryError('Anno')
  const { saveState, retry } = useDraftAutosave({
    saveEdit: save,
    mergeEdits: merge,
    lastSavedAt: null,
  })
  useReportSave(report, saveState, retry)
  useEffect(() => {
    onEntryError('out of range')
  }, [onEntryError])
  return null
}

function Screen() {
  const { saveState, report } = useReportedSave()
  return (
    <>
      <output>{saveState?.kind}</output>
      <Editor report={report} />
    </>
  )
}

test('a field in error is reported once, not on every render', async () => {
  await act(async () => {
    render(<Screen />)
    await new Promise((resolve) => setTimeout(resolve, 20))
  })

  expect(screen.getByRole('status').textContent).toBe('blocked')
})
