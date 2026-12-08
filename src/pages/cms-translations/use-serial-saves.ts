import { useRef } from 'react'

import type { TranslationSaveOutcome } from './translations-types'

/**
 * Runs the saves of one open document one after another, each with the
 * newest draft revision known: the one the query last showed, or the one the
 * previous save answered. Two saves in a row (leaving a field, then a click
 * that copies the original) would otherwise both send the revision the first
 * of them has already moved on, and the second would come back stale for a
 * change the owner made themselves.
 */
export function useSerialSaves(queriedRevision: number) {
  const savedRevision = useRef(0)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  return (
    save: (revision: number) => Promise<TranslationSaveOutcome>,
  ): Promise<TranslationSaveOutcome> => {
    const run = queue.current.then(async () => {
      const outcome = await save(
        Math.max(queriedRevision, savedRevision.current),
      )
      if (outcome.kind === 'saved') {
        savedRevision.current = outcome.revision
      }
      return outcome
    })
    queue.current = run.catch(() => undefined)
    return run
  }
}
