import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'

import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { toKindName } from '../../entities/release/to-document-label'
import { toReleaseAnchor } from '../../entities/release/to-release-anchor'
import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'
import type { Overview } from './overview-page'

const COPY = CMS_AUDIT_MESSAGES.overview.failed

type FailedSchedule = Overview['failedSchedules'][number]

function toFailedDetail({ at, failure, documents }: FailedSchedule) {
  const when = COPY.scheduledFor(formatCmsDateTime(at), COPY.causes[failure])
  // The kind only when every document shares it («Nota · …»).
  const kinds = new Set(
    documents.map(({ collection }) => toKindName(collection)),
  )
  const [kind] = kinds
  return kind === undefined || kinds.size > 1 ? when : `${kind} · ${when}`
}

/** Scheduled releases that failed, each leading to its row in Pubblica (P-D6). */
export function FailedSchedules({
  releases,
}: {
  releases: Overview['failedSchedules']
}) {
  if (releases.length === 0) {
    return null
  }
  return (
    <VStack as="section" gap={3}>
      <Heading level={3} accessibilityLevel={2}>
        {COPY.title}
      </Heading>
      <CmsList>
        {releases.map((release) => (
          <CmsRow
            key={release.releaseId}
            lead={<CmsToneIcon tone="block" />}
            title={
              release.documents.map(({ title }) => title).join(', ') ||
              CMS_PUBLISHING_MESSAGES.publish.releases.kinds.publish
            }
            description={toFailedDetail(release)}
            end={
              <Button
                size="sm"
                label={COPY.open}
                href={`${CMS_PATHNAME}/pubblica#${toReleaseAnchor(release.releaseId)}`}
              />
            }
          />
        ))}
      </CmsList>
    </VStack>
  )
}
