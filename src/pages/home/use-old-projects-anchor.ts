import { useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'

import { OLD_PROJECTS_ANCHOR } from '../../entities/redirect/redirect-rule'
import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'

/** A link to the v2 site's projects section lands on Lavori. */
export function useOldProjectsAnchor(locale: Locale) {
  const navigate = useNavigate()
  useEffect(() => {
    if (`/${window.location.hash}` !== OLD_PROJECTS_ANCHOR.from) {
      return
    }
    void navigate({
      to: toPathnameInLocale(OLD_PROJECTS_ANCHOR.to, locale),
      replace: true,
    })
  }, [locale, navigate])
}
