import { useQuery } from '@tanstack/react-query'

import { api } from '../../../convex/_generated/api'
import {
  isSavedDraftUsable,
  type SaveState,
} from '../../entities/draft/use-draft-autosave'
import {
  PROFILE_DOCUMENT,
  profileDraftQueryOptions,
} from '../../entities/profile/profile-draft'
import { usePublishDraft } from '../../entities/release/use-publish-draft'
import { useHomePreviewLink } from '../../features/home-preview/home-preview-link'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import type { Locale } from '../../shared/i18n/locale'

const PENDING_QUERY_OPTIONS = convexQueryOptions(
  api.publishing.getPendingChanges,
  {},
)

/**
 * The Profile draft in one locale with what the header does to it: preview
 * and publish wait until every edit is saved.
 */
export function useProfilePublishing(
  locale: Locale,
  reported: SaveState | null,
) {
  const draft = useQuery(profileDraftQueryOptions(locale))
  const saveState: SaveState = reported ?? {
    kind: 'saved',
    savedAt: draft.data?.savedAt ?? null,
  }
  const isSaved = isSavedDraftUsable(saveState)
  const revision = draft.data?.revision ?? null
  const canPublish = isSaved && revision !== null
  const preview = useHomePreviewLink({
    document: PROFILE_DOCUMENT,
    locale,
    isDisabled: !canPublish,
  })
  const { publishState, publishDraft } = usePublishDraft(PROFILE_DOCUMENT)
  const publishButtonProps = {
    variant: 'primary',
    isDisabled: !canPublish,
    clickAction: async () => {
      if (revision !== null) {
        await publishDraft(revision)
      }
    },
  } as const
  return {
    draft,
    saveState,
    isSaved,
    preview,
    publishState,
    publishButtonProps,
  }
}

/** The steps whose draft differs from the site. */
export function useChangedSteps(): ReadonlySet<string> {
  const pending = useQuery(PENDING_QUERY_OPTIONS)
  return new Set(
    (pending.data?.documents ?? [])
      .filter(({ collection }) => collection === 'milestone')
      .map(({ key }) => key),
  )
}
