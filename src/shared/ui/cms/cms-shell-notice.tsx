import { createContext, type ReactNode, useContext, useEffect } from 'react'
import { createPortal } from 'react-dom'

/** Where the shell's notice goes, and how a screen takes its place. */
export const CmsNoticeSlot = createContext<{
  slot: HTMLElement | null
  setIsTaken: (isTaken: boolean) => void
} | null>(null)

/**
 * A screen's own banner (a `CmsNotice`), where the shell puts the drafts
 * notice and instead of it, while this is on the page.
 */
export function CmsShellNotice({ children }: { children: ReactNode }) {
  const shell = useContext(CmsNoticeSlot)
  const setIsTaken = shell?.setIsTaken
  useEffect(() => {
    setIsTaken?.(true)
    return () => {
      setIsTaken?.(false)
    }
  }, [setIsTaken])

  return shell?.slot ? createPortal(children, shell.slot) : null
}
