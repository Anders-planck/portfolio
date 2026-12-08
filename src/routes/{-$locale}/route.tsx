import { createFileRoute, Outlet } from '@tanstack/react-router'

import { loadEnabledLocales } from '../../entities/site-settings/load-enabled-locales'
import { PageErrorPage } from '../../pages/page-error/page-error-page'
import { guardLocaleSegment } from '../../shared/i18n/guard-locale-segment'

// IT has no prefix; `/en`, `/fr`, `/de` serve the same pages in their locale
// while the owner keeps them on.
export const Route = createFileRoute('/{-$locale}')({
  beforeLoad: async ({ context, params }) => {
    guardLocaleSegment(
      params.locale,
      await loadEnabledLocales(context.queryClient),
    )
  },
  component: Outlet,
  // A page whose data failed keeps the shell around its error.
  errorComponent: PageErrorPage,
})
