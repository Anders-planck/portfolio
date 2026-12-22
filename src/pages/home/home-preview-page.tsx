import { Banner } from '@astryxdesign/core/Banner'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useAction } from 'convex/react'

import { api } from '../../../convex/_generated/api'
import { appearancePreviewQueryOptions } from '../../entities/appearance/appearance-query-options'
import {
  type HomePreview,
  homePreviewQueryOptions,
} from '../../entities/home/home-query-options'
import { useLocale } from '../../shared/i18n/use-locale'
import { HOME_COPY } from './home-copy'
import { HomeStage } from './home-stage'

/**
 * Home with the draft a preview link names (ADR 0003), marked as a draft
 * on the page. The token is checked again on every read, so an expired
 * link says so instead of showing an old answer.
 */
export function HomePreviewPage({ token }: { token: string }) {
  const locale = useLocale()
  const copy = HOME_COPY[locale].preview
  const getPreview = useAction(api.home.getPreview)
  const preview = useQuery(
    homePreviewQueryOptions(getPreview, { token, locale }),
  )

  const theme = useThemeDraftStatus(token, preview.data)

  if (preview.isPending || theme === 'pending') {
    return (
      <Stack paddingInline={8} paddingBlockStart={8}>
        <Text type="body" role="status">
          {copy.loading}
        </Text>
      </Stack>
    )
  }
  if (preview.isError || theme === 'failed') {
    return (
      <Stack paddingInline={8} paddingBlockStart={8}>
        <Banner status="error" title={copy.failed} />
      </Stack>
    )
  }
  switch (preview.data.status) {
    case 'expired':
      return (
        <Stack paddingInline={8} paddingBlockStart={8}>
          <Banner status="warning" title={copy.expired} />
        </Stack>
      )
    case 'no-draft':
      return (
        <Stack paddingInline={8} paddingBlockStart={8}>
          <Banner status="info" title={copy.noDraft} />
        </Stack>
      )
    case 'shown':
      return (
        <Stack gap={4} paddingBlockStart={8}>
          <Stack paddingInline={8}>
            <Banner status="warning" title={copy.draftNotice} />
          </Stack>
          <HomeStage home={preview.data.home} locale={locale} />
        </Stack>
      )
  }
}

/**
 * A theme draft is on the page only once its CSS is read (`useAppearance`):
 * until then, or if it cannot be, the page must not call the published look
 * a draft. Any other draft has nothing to wait for.
 */
function useThemeDraftStatus(
  token: string,
  preview: HomePreview | undefined,
): 'ready' | 'pending' | 'failed' {
  const isThemeDraft =
    preview?.status === 'shown' && preview.collection === 'appearance'
  const theme = useQuery(
    appearancePreviewQueryOptions(isThemeDraft ? token : undefined),
  )
  if (!isThemeDraft || theme.data) {
    return 'ready'
  }
  return theme.isPending ? 'pending' : 'failed'
}
