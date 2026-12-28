import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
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
  const first = Object.values(held)[0]
  useHeldField(first?.label ?? '', first !== undefined)
  const store = useMemo(() => ({ held, onHold }), [held, onHold])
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
