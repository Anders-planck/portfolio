import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { useHeldField } from './entry-errors'

/** A refused text, with the saved value it was typed over. */
export interface HeldText {
  seen: string
  text: string
  label: string
}

type HeldEntries = Readonly<Record<string, HeldText>>

interface HeldTextsStore {
  held: HeldEntries
  onHold: (field: string, entry: HeldText | null) => void
  /** Moves the texts of `list`'s rows to their new position, or drops them. */
  onRows: (list: string, toIndex: (index: number) => number | null) => void
  /** Drops every text held under `prefix` (`milestones.<key>.`). */
  onRelease: (prefix: string) => void
}

const HeldTextsContext = createContext<HeldTextsStore | null>(null)

/**
 * Keeps the refused texts of a page by `scope` (a locale, or one for every
 * locale) while the owner stays on it: the editor under it remounts when the
 * locale changes, and its panels close. While the scope shown holds one, the
 * autosave says it is not saved.
 */
export function HeldTexts({
  scope,
  children,
}: {
  scope: string
  children: ReactNode
}) {
  const [byScope, setByScope] = useState<Readonly<Record<string, HeldEntries>>>(
    {},
  )
  const held = useMemo(() => byScope[scope] ?? {}, [byScope, scope])
  const onHold = useCallback(
    (field: string, entry: HeldText | null) => {
      setByScope((current) => {
        const others = Object.fromEntries(
          Object.entries(current[scope] ?? {}).filter(([key]) => key !== field),
        )
        return {
          ...current,
          [scope]: entry === null ? others : { ...others, [field]: entry },
        }
      })
    },
    [scope],
  )
  const onRows = useCallback(
    (list: string, toIndex: (index: number) => number | null) => {
      const prefix = `${list}.`
      setByScope((current) => {
        const moved = Object.entries(current[scope] ?? {}).flatMap(
          ([key, entry]) => {
            if (!key.startsWith(prefix)) {
              return [[key, entry] as const]
            }
            const [index, ...tail] = key.slice(prefix.length).split('.')
            const to = toIndex(Number(index))
            return to === null
              ? []
              : [[[list, to, ...tail].join('.'), entry] as const]
          },
        )
        return { ...current, [scope]: Object.fromEntries(moved) }
      })
    },
    [scope],
  )
  const onRelease = useCallback(
    (prefix: string) => {
      setByScope((current) => ({
        ...current,
        [scope]: Object.fromEntries(
          Object.entries(current[scope] ?? {}).filter(
            ([key]) => !key.startsWith(prefix),
          ),
        ),
      }))
    },
    [scope],
  )
  const first = Object.values(held)[0]
  useHeldField(first?.label ?? '', first !== undefined)
  const store = useMemo(
    () => ({ held, onHold, onRows, onRelease }),
    [held, onHold, onRows, onRelease],
  )
  return (
    <HeldTextsContext.Provider value={store}>
      {children}
    </HeldTextsContext.Provider>
  )
}

/**
 * The refused text of `field`, held by the page (`HeldTexts`), or by the
 * field itself where no page holds it.
 */
export function useHeldText(field: string) {
  const store = useContext(HeldTextsContext)
  const [own, setOwn] = useState<HeldText | null>(null)
  const onHold = store?.onHold
  const setHeld = useCallback(
    (entry: HeldText | null) => {
      if (onHold === undefined) {
        setOwn(entry)
      } else {
        onHold(field, entry)
      }
    },
    [onHold, field],
  )
  return [store === null ? own : (store.held[field] ?? null), setHeld] as const
}

/**
 * The held text of `field` while it still stands over the saved `seen`:
 * saved elsewhere since, or another row moved here, it is let go.
 */
export function useStandingHeldText(field: string, seen: string) {
  const [held, setHeld] = useHeldText(field)
  const isStale = held !== null && held.seen !== seen
  useEffect(() => {
    if (isStale) {
      setHeld(null)
    }
  }, [isStale, setHeld])
  return [isStale ? null : held, setHeld] as const
}

/**
 * What a list calls when a row goes or moves, so the refused texts of its
 * rows (`list.<index>.…`) stay with their row.
 */
export function useHeldRows(list: string) {
  const onRows = useContext(HeldTextsContext)?.onRows
  return useMemo(
    () => ({
      remove: (removed: number) =>
        onRows?.(list, (index) =>
          index === removed ? null : index > removed ? index - 1 : index,
        ),
      swap: (from: number, to: number) =>
        onRows?.(list, (index) =>
          index === from ? to : index === to ? from : index,
        ),
    }),
    [onRows, list],
  )
}

/** What a page part calls when what it held is gone for good (a deleted row). */
export function useHeldRelease() {
  return useContext(HeldTextsContext)?.onRelease
}
