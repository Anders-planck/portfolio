import { useCallback, useEffect, useState } from 'react'

import { useLocale } from '../../shared/i18n/use-locale'
import { useIsOnline } from '../../shared/ui/use-is-online'
import { watchFirstRest } from './watch-first-rest'

/** What the portrait has to say over the page, one thing at a time. */
export type SiteNoticeKind = 'language' | 'offline' | 'idle' | 'awake'

/** The notices that go by themselves, once read. */
const SHOWN_FOR_MS: Partial<Record<SiteNoticeKind, number>> = {
  language: 8000,
  awake: 4000,
}

/**
 * The notice to show: the network lost (until it is back), the language just
 * changed, or a reader still for a minute. Closing one keeps it closed until
 * its cause happens again.
 */
export function useSiteNotice(): {
  notice: SiteNoticeKind | null
  closeNotice: () => void
} {
  const locale = useLocale()
  const isOnline = useIsOnline()
  const [notice, setNotice] = useState<SiteNoticeKind | null>(null)
  const [seen, setSeen] = useState({ locale, isOnline })

  if (seen.locale !== locale || seen.isOnline !== isOnline) {
    setSeen({ locale, isOnline })
    if (seen.isOnline !== isOnline) {
      setNotice(isOnline ? null : 'offline')
    } else if (isOnline) {
      setNotice('language')
    }
  }

  // A second change of language starts its time again.
  useEffect(() => {
    const shownForMs = notice === null ? undefined : SHOWN_FOR_MS[notice]
    if (shownForMs === undefined) {
      return
    }
    const timer = setTimeout(() => {
      setNotice(null)
    }, shownForMs)
    return () => {
      clearTimeout(timer)
    }
  }, [notice, locale])

  useEffect(
    () =>
      watchFirstRest({
        onRest: () => {
          // Offline, the strip of its gesture could not come.
          if (navigator.onLine) {
            setNotice((current) => current ?? 'idle')
          }
        },
        onReturn: () => {
          setNotice((current) => (current === 'idle' ? 'awake' : current))
        },
      }),
    [],
  )

  const closeNotice = useCallback(() => {
    setNotice(null)
  }, [])
  return { notice, closeNotice }
}
