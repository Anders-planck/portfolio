import { Button } from '@astryxdesign/core/Button'
import { Link } from '@astryxdesign/core/Link'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { ProjectRow } from '../../entities/project/project-draft'
import { PublishOutcomeBanner } from '../../entities/release/publish-outcome-banner'
import { usePublishSelection } from '../../entities/release/use-publish-selection'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { toBlockedChangedRows, toSelectionOfChangedRows } from './project-rows'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/**
 * Puts every project not yet live as its draft is (new, moved, hidden or
 * edited) live in one release. The publish rules run on all of them; a
 * blocked publish says why and changes nothing.
 */
export function PublishProjectsButton({
  rows,
}: {
  rows: readonly ProjectRow[]
}) {
  const { publishState, publishSelection } = usePublishSelection()
  const selection = toSelectionOfChangedRows(rows)
  const blocked = toBlockedChangedRows(rows)

  return (
    <VStack gap={3}>
      {selection.length === 0 && blocked.length === 0 ? (
        <Text type="supporting" color="secondary">
          {LIST_COPY.nothingToPublish}
        </Text>
      ) : (
        selection.length > 0 && (
          <Button
            variant="primary"
            label={LIST_COPY.publishChanges(String(selection.length))}
            clickAction={() => publishSelection(selection)}
          />
        )
      )}
      {blocked.length > 0 && (
        <VStack gap={1}>
          <Text type="supporting" role="status">
            {LIST_COPY.leftOutTitle}
          </Text>
          {blocked.map((row) => (
            <Link key={row.key} href={`${CMS_PATHNAME}/progetti/${row.key}`}>
              {LIST_COPY.leftOut(
                row.title === '' ? LIST_COPY.untitled : row.title,
                LIST_COPY.blocks(String(row.blockCount)),
              )}
            </Link>
          ))}
        </VStack>
      )}
      <PublishOutcomeBanner publishState={publishState} />
    </VStack>
  )
}
