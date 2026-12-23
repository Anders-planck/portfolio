import { useQuery } from '@tanstack/react-query'

import { milestoneDraftQueryOptions } from '../../entities/milestone/milestone-draft'
import { usePublishDraft } from '../../entities/release/use-publish-draft'
import { useHomePreviewLink } from '../../features/home-preview/home-preview-link'
import type { Locale } from '../../shared/i18n/locale'

/** The step's draft in one locale with its preview and publish. */
export function useStepPublishing(
  key: string,
  locale: Locale,
  isSaved: boolean,
) {
  const draft = useQuery(milestoneDraftQueryOptions(key, locale))
  const document = { collection: 'milestone', key } as const
  const revision = draft.data?.revision ?? null
  const preview = useHomePreviewLink({
    document,
    locale,
    size: 'sm',
    isDisabled: !isSaved || revision === null,
  })
  const { publishState, publishDraft } = usePublishDraft(document)
  return { draft, revision, preview, publishState, publishDraft }
}
