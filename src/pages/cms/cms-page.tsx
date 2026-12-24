import { AppShell } from '@astryxdesign/core/AppShell'
import { Banner } from '@astryxdesign/core/Banner'
import { LinkProvider } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'
import { Theme } from '@astryxdesign/core/theme'
import { useQuery } from '@tanstack/react-query'
import { Outlet } from '@tanstack/react-router'

import { api } from '../../../convex/_generated/api'
import { themes } from '../../astryx-themes'
import { OwnerAuthProvider } from '../../features/owner-auth/owner-auth-provider'
import { useViewer } from '../../features/owner-auth/use-viewer'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { ASTRYX_ITALIAN_OVERRIDES } from '../../shared/i18n/astryx-italian-overrides'
import { AstryxLocaleProvider } from '../../shared/i18n/astryx-locale-provider'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { RouterLink } from '../../shared/router/router-link'
import { CmsAccessScreen } from '../../widgets/cms-access/cms-access-screen'
import { CmsErrorBoundary } from '../../widgets/cms-shell/cms-error-boundary'
import { CmsShell } from '../../widgets/cms-shell/cms-shell'

const MENU_COUNTS_QUERY_OPTIONS = convexQueryOptions(
  api.overview.getMenuCounts,
  {},
)

/**
 * `/cms`: signs the CMS in (ADR 0005) and lets only the owner past Accesso.
 * Every CMS screen renders inside it, without the site shell. The backend
 * checks the owner again on every call; this only decides what to show.
 */
export function CmsPage() {
  return (
    // The CMS has its own look, the cms theme (the CMS boards', light only),
    // whatever the owner publishes for the site.
    <Theme theme={themes.cms} mode="light">
      <LinkProvider component={RouterLink}>
        <AstryxLocaleProvider overrides={ASTRYX_ITALIAN_OVERRIDES}>
          <OwnerAuthProvider>
            <CmsGate />
          </OwnerAuthProvider>
        </AstryxLocaleProvider>
      </LinkProvider>
    </Theme>
  )
}

function CmsGate() {
  const viewer = useViewer()
  switch (viewer.status) {
    case 'loading':
      return (
        <AppShell contentPadding={8} variant="surface">
          <Text type="body" role="status">
            {CMS_MESSAGES.shell.loading}
          </Text>
        </AppShell>
      )
    case 'error':
      return (
        <AppShell contentPadding={8} variant="surface">
          <Banner
            status="error"
            title={CMS_MESSAGES.shell.errorTitle}
            description={CMS_MESSAGES.shell.errorDescription}
          />
        </AppShell>
      )
    case 'signed-out':
      return <CmsAccessScreen isSignedInAsOther={false} />
    case 'not-owner':
      return <CmsAccessScreen isSignedInAsOther />
    case 'owner':
      return <OwnerCms ownerName={viewer.login} />
  }
}

/** The shell with the menu's counts; it works without them while they load. */
function OwnerCms({ ownerName }: { ownerName: string }) {
  const counts = useQuery(MENU_COUNTS_QUERY_OPTIONS)
  return (
    <CmsShell counts={counts.data} ownerName={ownerName}>
      <CmsErrorBoundary>
        <Outlet />
      </CmsErrorBoundary>
    </CmsShell>
  )
}
