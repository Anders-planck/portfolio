import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Stack'

import { PublishOutcomeBanner } from '../../entities/release/publish-outcome-banner'
import {
  type DraftDocument,
  usePublishDraft,
} from '../../entities/release/use-publish-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'

const PUBLISH_COPY = CMS_MESSAGES.publish

/**
 * Publishes a document's draft now, at `revision` (null: nothing saved
 * yet). The button stays busy while a publish runs, and a publish whose
 * answer was lost is retried with the same request id (DATA-06).
 */
export function PublishDraftButton({
  document,
  revision,
  isDisabled,
}: {
  document: DraftDocument
  revision: number | null
  isDisabled: boolean
}) {
  const { publishState, publishDraft } = usePublishDraft(document)

  return (
    <VStack gap={3}>
      <Button
        variant="primary"
        label={PUBLISH_COPY.action}
        isDisabled={isDisabled || revision === null}
        clickAction={async () => {
          if (revision !== null) {
            await publishDraft(revision)
          }
        }}
      />
      <PublishOutcomeBanner publishState={publishState} />
    </VStack>
  )
}
