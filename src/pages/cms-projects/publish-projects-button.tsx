import { Button } from '@astryxdesign/core/Button'
import { Link } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'

import type { ProjectRow } from '../../entities/project/project-draft'
import type { usePublishSelection } from '../../entities/release/use-publish-selection'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { toRowTitle } from './project-row-facts'
import { toBlockedChangedRows, toSelectionOfChangedRows } from './project-rows'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/**
 * Puts every project not yet live as its draft is (new, moved, hidden or
 * edited) live in one release, or says there is nothing to publish. The
 * publish rules run on all of them; a blocked publish changes nothing.
 */
export function PublishProjectsButton({
  rows,
  publishSelection,
}: {
  rows: readonly ProjectRow[]
  publishSelection: ReturnType<typeof usePublishSelection>['publishSelection']
}) {
  const selection = toSelectionOfChangedRows(rows)
  if (selection.length === 0) {
    return toBlockedChangedRows(rows).length === 0 ? (
      <Text type="supporting" color="secondary">
        {LIST_COPY.nothingToPublish}
      </Text>
    ) : null
  }
  return (
    <Button
      label={LIST_COPY.publishChanges(String(selection.length))}
      clickAction={() => publishSelection(selection)}
    />
  )
}

/** The changed projects a rule keeps out of the publish, one line each. */
export function LeftOutProjects({ rows }: { rows: readonly ProjectRow[] }) {
  return toBlockedChangedRows(rows).map((row) => (
    <CmsNotice key={row.key} lead={LIST_COPY.leftOutTitle}>
      {/* Inside the message, so a long title wraps with it: at the end of the
          line it could not, and squeezed the message to a letter a line. */}
      <Link
        href={`${CMS_PATHNAME}/progetti/${row.key}`}
        color="inherit"
        weight="semibold"
        hasUnderline
        className="py-3.5"
      >
        {LIST_COPY.leftOut(
          toRowTitle(row),
          LIST_COPY.blocks(String(row.blockCount)),
        )}
      </Link>
    </CmsNotice>
  ))
}
