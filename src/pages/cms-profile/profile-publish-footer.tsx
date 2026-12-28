import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Stack'
import { useQuery } from '@tanstack/react-query'
import type { ComponentProps } from 'react'

import { profileFindingsQueryOptions } from '../../entities/profile/profile-draft'
import {
  PublishBlockedNotice,
  toBlocksBeside,
} from '../../entities/release/publish-blocked-notice'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import type { ProfilePublishState } from './profile-publish-outcome'

/** The Profile's blocks still there after a publish the checks stopped. */
export function useProfileBlocks(publishState: ProfilePublishState) {
  const findings = useQuery(profileFindingsQueryOptions())
  return publishState.kind === 'refusedForTitle'
    ? []
    : toBlocksBeside(publishState, findings.data ?? [])
}

/** «Pubblica il profilo», under the blocks it was stopped by (ProfiloBloccato). */
export function ProfilePublishFooter({
  blocks,
  ...publish
}: Omit<ComponentProps<typeof Button>, 'label'> & {
  blocks: ReturnType<typeof useProfileBlocks>
}) {
  const button = (className?: string) => (
    <Button
      size="lg"
      className={className}
      label={CMS_MESSAGES.profile.publish}
      {...publish}
    />
  )
  // `flex-1` widens it in the footer's row; in a column it would take its height.
  return blocks.length === 0 ? (
    button('flex-1')
  ) : (
    <VStack gap={2} className="flex-1">
      <PublishBlockedNotice blocks={blocks} />
      {button()}
    </VStack>
  )
}
