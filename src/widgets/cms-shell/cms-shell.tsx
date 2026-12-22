import { AppShell } from '@astryxdesign/core/AppShell'
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from '@astryxdesign/core/SideNav'
import { useLocation } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { SignOutButton } from '../../features/owner-auth/sign-out-button'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'

const NAVIGATION_COPY = CMS_MESSAGES.navigation

interface CmsScreen {
  href: string
  label: string
}

/** CMS screens of the Contenuti group, in menu order. */
const CONTENT_SCREENS: readonly CmsScreen[] = [
  { href: CMS_PATHNAME, label: NAVIGATION_COPY.overview },
  { href: `${CMS_PATHNAME}/profilo`, label: NAVIGATION_COPY.profile },
  { href: `${CMS_PATHNAME}/progetti`, label: NAVIGATION_COPY.projects },
  { href: `${CMS_PATHNAME}/note`, label: NAVIGATION_COPY.notes },
]

/** CMS screens of the Sito group (mockups `cms-pagine`, `cms-scena`). */
const SITE_SCREENS: readonly CmsScreen[] = [
  { href: `${CMS_PATHNAME}/pagine`, label: NAVIGATION_COPY.pages },
  { href: `${CMS_PATHNAME}/scena`, label: NAVIGATION_COPY.scene },
  { href: `${CMS_PATHNAME}/animazioni`, label: NAVIGATION_COPY.motion },
  { href: `${CMS_PATHNAME}/tema`, label: NAVIGATION_COPY.theme },
  { href: `${CMS_PATHNAME}/navigazione`, label: NAVIGATION_COPY.navigation },
]

/** CMS screens of the Qualità group, in the mockups' order. */
const QUALITY_SCREENS: readonly CmsScreen[] = [
  { href: `${CMS_PATHNAME}/media`, label: NAVIGATION_COPY.media },
  { href: `${CMS_PATHNAME}/fonti`, label: NAVIGATION_COPY.sources },
  { href: `${CMS_PATHNAME}/traduzioni`, label: NAVIGATION_COPY.translations },
  { href: `${CMS_PATHNAME}/regole`, label: NAVIGATION_COPY.rules },
]

/** CMS screens of the Pubblicazione group: what goes live and its audit trail. */
const PUBLISHING_SCREENS: readonly CmsScreen[] = [
  { href: `${CMS_PATHNAME}/pubblica`, label: NAVIGATION_COPY.publish },
  { href: `${CMS_PATHNAME}/cronologia`, label: NAVIGATION_COPY.history },
  { href: `${CMS_PATHNAME}/cestino`, label: NAVIGATION_COPY.trash },
  { href: `${CMS_PATHNAME}/attivita`, label: NAVIGATION_COPY.activity },
  { href: `${CMS_PATHNAME}/sessioni`, label: NAVIGATION_COPY.sessions },
]

/**
 * The frame of every CMS screen after sign-in: AppShell with a SideNav in
 * four groups, "Contenuti", "Sito", "Qualità" and "Pubblicazione" (PLAN, CMS
 * app). Groups list only screens that exist.
 */
export function CmsShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <AppShell
      contentPadding={6}
      // The mockups' page under white cards.
      variant="wash"
      sideNav={
        <SideNav
          header={<SideNavHeading heading={CMS_MESSAGES.brand} />}
          footer={<SignOutButton />}
        >
          <SideNavSection title={NAVIGATION_COPY.content}>
            {CONTENT_SCREENS.map((screen) => (
              <SideNavItem
                key={screen.href}
                label={screen.label}
                href={screen.href}
                isSelected={isOnScreen(pathname, screen.href)}
              />
            ))}
          </SideNavSection>
          <SideNavSection title={NAVIGATION_COPY.site}>
            {SITE_SCREENS.map((screen) => (
              <SideNavItem
                key={screen.href}
                label={screen.label}
                href={screen.href}
                isSelected={pathname === screen.href}
              />
            ))}
            <SideNavItem label={NAVIGATION_COPY.viewSite} href="/" />
          </SideNavSection>
          <SideNavSection title={NAVIGATION_COPY.quality}>
            {QUALITY_SCREENS.map((screen) => (
              <SideNavItem
                key={screen.href}
                label={screen.label}
                href={screen.href}
                isSelected={isOnScreen(pathname, screen.href)}
              />
            ))}
          </SideNavSection>
          <SideNavSection title={NAVIGATION_COPY.publishing}>
            {PUBLISHING_SCREENS.map((screen) => (
              <SideNavItem
                key={screen.href}
                label={screen.label}
                href={screen.href}
                isSelected={isOnScreen(pathname, screen.href)}
              />
            ))}
          </SideNavSection>
        </SideNav>
      }
    >
      {children}
    </AppShell>
  )
}

/** Whether the page shows the screen or one of its pages (`/cms/note/…`). */
function isOnScreen(pathname: string, screenHref: string) {
  return (
    pathname === screenHref ||
    (screenHref !== CMS_PATHNAME && pathname.startsWith(`${screenHref}/`))
  )
}
