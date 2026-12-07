import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Stack'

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
  isDisabled,
}: {
  documents: readonly ReviewedDocument[]
  label: string
  isDisabled: boolean
}) {
  const { publishState, publishDrafts } = usePublishDrafts(documents)

  return (
    <VStack gap={3}>
      <Button
        variant="primary"
        label={label}
        isDisabled={isDisabled}
        clickAction={publishDrafts}
      />
      <PublishOutcomeBanner publishState={publishState} />
    </VStack>
  )
}
