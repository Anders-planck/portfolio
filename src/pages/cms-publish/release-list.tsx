import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { toKindAndTitle } from '../../entities/release/to-document-label'
import { WholeText } from '../../entities/release/whole-text'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import { CmsStatus } from '../../shared/ui/cms/cms-status'

export type ReleaseEntry = FunctionReturnType<
  typeof api.publishing.listReleases
>[number]

const COPY = CMS_PUBLISHING_MESSAGES.publish.releases
const ROLLBACK_COPY = CMS_PUBLISHING_MESSAGES.publish.rollback

/** A longer list is a tall column of names on a phone. */
const NAMED_DOCUMENTS = 2

/** What a release did, in the owner's words. */
export function toReleaseSummary(
  release: ReleaseEntry,
  releases: readonly ReleaseEntry[],
): string {
  if (release.kind === 'rollback') {
    const restored = releases.find(
      (entry) => entry.releaseId === release.restoredReleaseId,
    )
    return restored === undefined
      ? COPY.rolledBackToUnknown
      : COPY.rolledBackTo(formatCmsDateTime(restored.at))
  }
  if (release.documents.length === 0) {
    return COPY.kinds.publish
  }
  const names = release.documents
    .slice(0, NAMED_DOCUMENTS)
    .map((document) => toKindAndTitle(document.collection, document.title))
    .join(', ')
  const others = release.documents.length - NAMED_DOCUMENTS
  return others > 0 ? COPY.andMore(names, others) : names
}

function toStatus(release: ReleaseEntry) {
  if (release.status === 'failed') {
    return {
      tone: 'err',
      label:
        release.failure === 'conflict'
          ? COPY.statuses.failedConflict
          : COPY.statuses.failedRules,
    } as const
  }
  if (release.status === 'scheduled') {
    return { tone: 'info', label: COPY.statuses.scheduled } as const
  }
  return release.isCurrent
    ? ({ tone: 'ok', label: COPY.statuses.current } as const)
    : ({ tone: 'muted', label: COPY.statuses.published } as const)
}

/** The note names the release; what it carried and its warnings follow. */
function toLines(release: ReleaseEntry, releases: readonly ReleaseEntry[]) {
  const summary = toReleaseSummary(release, releases)
  const details = [
    formatCmsDateTime(release.at),
    ...(release.note === '' ? [] : [summary]),
    ...(release.warningCount === 0
      ? []
      : [COPY.warnings(String(release.warningCount))]),
  ].join(' · ')
  return {
    title: (
      <WholeText>{release.note === '' ? summary : release.note}</WholeText>
    ),
    description: <WholeText>{details}</WholeText>,
  }
}

export interface ReleaseListProps {
  releases: readonly ReleaseEntry[]
  onRollback: (release: ReleaseEntry) => void
}

/**
 * The site's releases, newest first: each with its note, what it carried,
 * whether it is live, due, or failed, and a way back to any published one
 * except the one that is live now.
 */
export function ReleaseList({ releases, onRollback }: ReleaseListProps) {
  return (
    <VStack gap={3}>
      <Heading level={3} accessibilityLevel={2}>
        {COPY.title}
      </Heading>
      {releases.length === 0 ? (
        <CmsEmpty title={COPY.empty} />
      ) : (
        <CmsList label={COPY.title}>
          {releases.map((release) => (
            <CmsRow
              key={release.releaseId}
              {...toLines(release, releases)}
              end={
                <HStack align="center" className="gap-3.5">
                  <CmsStatus {...toStatus(release)} />
                  {release.status === 'published' && !release.isCurrent ? (
                    <Button
                      size="sm"
                      label={ROLLBACK_COPY.actionFor(
                        formatCmsDateTime(release.at),
                      )}
                      clickAction={() => {
                        onRollback(release)
                        return Promise.resolve()
                      }}
                    >
                      {ROLLBACK_COPY.action}
                    </Button>
                  ) : (
                    // The boards keep the button's column, empty.
                    <HStack />
                  )}
                </HStack>
              }
            />
          ))}
        </CmsList>
      )}
    </VStack>
  )
}
