import { type RefObject, useEffect, useRef, useState } from 'react'

/**
 * The text of a field while the owner writes it. A text that changes elsewhere
 * replaces it, unless the owner is typing: then theirs stays in the field and
 * is held (`isHeld`, the conflict rule) until they type again or act on it.
 */
export function useFieldDraft(saved: string) {
  const [state, setState] = useState({
    seen: saved,
    draft: saved,
    // Our saves not back yet, oldest first: they come back in that order.
    sent: [] as readonly string[],
    isTyping: false,
    isHeld: false,
  })
  // Typed and not yet sent: what to save if the field goes away.
  const unsent = useRef<string | null>(null)

  if (saved !== state.seen) {
    // Our own save coming back, even an earlier one, is not a change made
    // elsewhere.
    const back = state.sent.indexOf(saved)
    const isElsewhere = back === -1
    setState({
      ...state,
      seen: saved,
      sent: state.sent.slice(back + 1),
      draft: isElsewhere && !state.isTyping ? saved : state.draft,
      isHeld: isElsewhere && state.isTyping,
    })
  }
  useEffect(() => {
    if (state.isHeld) {
      unsent.current = null
    }
  }, [state.isHeld])

  return {
    draft: state.draft,
    isHeld: state.isHeld,
    unsent,
    type: (text: string) => {
      unsent.current = text
      setState((now) => ({
        ...now,
        draft: text,
        isTyping: true,
        isHeld: false,
      }))
    },
    send: (text: string) => {
      unsent.current = null
      setState((now) => ({
        ...now,
        // A text already saved never comes back.
        sent: text === now.seen ? now.sent : [...now.sent, text],
        isTyping: false,
        isHeld: false,
      }))
    },
  }
}

/**
 * Sends what is still unsent when the field goes away: a panel closed by
 * Escape unmounts a focused field without a blur.
 */
export function useSaveOnLeave(
  unsent: RefObject<string | null>,
  save: (text: string) => Promise<boolean>,
) {
  const latestSave = useRef(save)
  useEffect(() => {
    latestSave.current = save
  })
  useEffect(
    () => () => {
      if (unsent.current !== null) {
        void latestSave.current(unsent.current)
      }
    },
    [unsent],
  )
}
