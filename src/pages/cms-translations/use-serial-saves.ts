import { useRef } from 'react'

/** What a save or a review answers: a saved one carries the new revision. */
interface TurnOutcome {
  kind: string
  revision?: number
}

/**
 * Runs the writes of one open document (saves and reviews) one after
 * another, each with the newest draft revision known: the one the query last
 * showed, or the one the previous save answered. Two writes in a row (leaving
 * a field, then a click that copies the original or marks it reviewed) would
 * otherwise both send the revision the first has already moved on, and the
 * second would come back stale for a change the owner made themselves.
 */
export function useSerialSaves(queriedRevision: number) {
  const savedRevision = useRef(0)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  return <Outcome extends TurnOutcome>(
    write: (revision: number) => Promise<Outcome>,
  ): Promise<Outcome> => {
    const run = queue.current.then(async () => {
      const outcome = await write(
        Math.max(queriedRevision, savedRevision.current),
      )
      if (outcome.kind === 'saved' && outcome.revision !== undefined) {
        savedRevision.current = outcome.revision
      }
      return outcome
    })
    queue.current = run.catch(() => undefined)
    return run
  }
}
