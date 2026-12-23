import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Stack'

import { useIsPublishing } from '../../entities/release/publish-in-flight'
import { PublishOutcomeBanner } from '../../entities/release/publish-outcome-banner'
import {
  type ReviewedDocument,
  usePublishDrafts,
} from '../../entities/release/use-publish-drafts'

/**
 * Publishes several reviewed drafts as one release (a swap of two steps'
 * faces goes live as a pair). The button stays busy while the publish runs.
 */
export function PublishDraftsButton({
  documents,
  label,
}: {
  documents: readonly ReviewedDocument[]
  label: string
}) {
  const { publishState, publishDrafts } = usePublishDrafts(documents)
  const isPublishing = useIsPublishing()

  return (
    <VStack gap={3}>
      <Button
        variant="primary"
        label={label}
        isDisabled={isPublishing}
        clickAction={publishDrafts}
      />
      <PublishOutcomeBanner publishState={publishState} />
    </VStack>
  )
}
