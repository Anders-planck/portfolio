import { useQuery } from '@tanstack/react-query'

import {
  milestoneDraftQueryOptions,
  milestoneFindingsQueryOptions,
} from '../../entities/milestone/milestone-draft'
import { toBlocksBeside } from '../../entities/release/publish-blocked-notice'
import { usePublishDraft } from '../../entities/release/use-publish-draft'
import { useHomePreviewLink } from '../../features/home-preview/home-preview-link'
import type { Locale } from '../../shared/i18n/locale'

/**
 * The step's draft in one locale with its preview and publish, and the
 * blocks still there after a publish the checks stopped.
 */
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
  const findings = useQuery(milestoneFindingsQueryOptions(key))
  const blocks = toBlocksBeside(publishState, findings.data ?? [])
  return { draft, revision, preview, publishState, publishDraft, blocks }
}
