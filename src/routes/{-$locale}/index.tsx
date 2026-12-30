import { createFileRoute } from '@tanstack/react-router'

import { homeQueryOptions } from '../../entities/home/home-query-options'
import {
  profileQueryOptions,
  toPublishedProfile,
} from '../../entities/profile/profile-query-options'
import { HomePage } from '../../pages/home/home-page'
import { PageWaitingPage } from '../../pages/page-waiting/page-waiting-page'
import { toLocaleFromPathname } from '../../shared/i18n/locale'
import { toHomeHead } from '../../widgets/site-shell/to-home-head'
import { withStageArrival } from '../../widgets/stage/stage-arrival-link'

export const Route = createFileRoute('/{-$locale}/')({
  // Awaiting in the loader renders the published Home on the server.
  loader: async ({ context, location }) => {
    const locale = toLocaleFromPathname(location.pathname)
    const [profile] = await Promise.all([
      // Filled by the shell; extra, so a failure leaves only the Person out.
      context.queryClient.query(profileQueryOptions(locale)).catch(() => null),
      context.queryClient.query(homeQueryOptions(locale)),
    ])
    return { profile: toPublishedProfile(profile)?.fields ?? null }
  },
  head: ({ match, matches, loaderData }) =>
    withStageArrival(
      toHomeHead(match.pathname, matches, loaderData?.profile ?? null),
    ),
  component: HomePage,
  pendingComponent: PageWaitingPage,
})
