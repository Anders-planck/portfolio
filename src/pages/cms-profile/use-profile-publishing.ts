import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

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
import type { ProfilePublishState } from './profile-publish-outcome'

const PENDING_QUERY_OPTIONS = convexQueryOptions(
  api.publishing.getPendingChanges,
  {},
)

/**
 * The Profile draft in one locale with what the header does to it: preview
 * and publish wait until every edit is saved. A title line the phone cannot
 * hold is a block the server does not see, so publish is refused here.
 */
export function useProfilePublishing(
  locale: Locale,
  reported: SaveState | null,
  /** Title lines too wide for the phone; null when they were not measured. */
  titleBlocks: number | null,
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
  const isBlocked = (titleBlocks ?? 0) > 0
  // The last click was refused here: its banner stands while the line is too
  // wide, and an older publish's does not come back once it is fixed.
  const [isRefused, setIsRefused] = useState(false)
  const publishButtonProps = {
    variant: 'primary',
    isDisabled: !canPublish,
    clickAction: async () => {
      setIsRefused(isBlocked)
      if (revision !== null && !isBlocked) {
        await publishDraft(revision)
      }
    },
  } as const
  const lastPublish: ProfilePublishState = !isRefused
    ? publishState
    : isBlocked
      ? { kind: 'refusedForTitle' }
      : { kind: 'idle' }
  return {
    draft,
    saveState,
    isSaved,
    preview,
    publishState: lastPublish,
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
