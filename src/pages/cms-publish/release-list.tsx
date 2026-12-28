import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'
import { useEffect, useRef } from 'react'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { toKindAndTitle } from '../../entities/release/to-document-label'
import { toEditorPath } from '../../entities/release/to-editor-path'
import { toReleaseAnchor } from '../../entities/release/to-release-anchor'
import { WholeText } from '../../entities/release/whole-text'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import { CmsStatus } from '../../shared/ui/cms/cms-status'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'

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
  // A release of files only names no document.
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
      label: {
        rules: COPY.statuses.failedRules,
        trash: COPY.statuses.failedTrash,
        conflict: COPY.statuses.failedConflict,
        file: COPY.statuses.failedConflict,
      }[release.failure],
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
  const when = formatCmsDateTime(release.at)
  const details = [
    release.status === 'failed' ? COPY.scheduledFor(when) : when,
    ...(release.note === '' || summary === COPY.kinds.publish ? [] : [summary]),
    ...(release.warningCount === 0
      ? []
      : [COPY.warnings(String(release.warningCount))]),
  ].join(' · ')
  return {
    title: release.note === '' ? summary : release.note,
    details,
  }
}

/**
 * A failed release opens what failed it: a stale file waits in Media, a
 * media in the Cestino.
 */
function toFailedPath({ documents, failure }: ReleaseEntry) {
  if (failure === 'trash') {
    return '/cms/cestino'
  }
  const [first] = documents
  return failure === 'file' || first === undefined
    ? '/cms/media'
    : toEditorPath(first)
}

/** A failed release opens what failed it; an older published one goes back. */
function toAction(
  release: ReleaseEntry,
  title: string,
  onRollback: (release: ReleaseEntry) => void,
) {
  if (release.status === 'failed') {
    return (
      <Button
        size="sm"
        label={COPY.openFor(title)}
        href={toFailedPath(release)}
      >
        {COPY.open}
      </Button>
    )
  }
  if (release.status === 'published' && !release.isCurrent) {
    return (
      <Button
        size="sm"
        label={ROLLBACK_COPY.actionFor(formatCmsDateTime(release.at))}
        clickAction={() => {
          onRollback(release)
          return Promise.resolve()
        }}
      >
        {ROLLBACK_COPY.action}
      </Button>
    )
  }
  // The boards keep the button's column, empty.
  return <HStack />
}

function ReleaseRow({
  release,
  releases,
  onRollback,
}: {
  release: ReleaseEntry
  releases: readonly ReleaseEntry[]
  onRollback: (release: ReleaseEntry) => void
}) {
  const { title, details } = toLines(release, releases)
  const row = useRef<HTMLElement>(null)
  // Panoramica's «Apri Pubblica» names the row; it may load after the page.
  useEffect(() => {
    if (window.location.hash === `#${toReleaseAnchor(release.releaseId)}`) {
      row.current?.scrollIntoView({ block: 'center' })
    }
  }, [release.releaseId])
  // On a phone a failed release's long status goes under its line.
  const isStatusBelow = useIsPhoneCms() && release.status === 'failed'
  const status = (
    <CmsStatus
      {...toStatus(release)}
      layout={isStatusBelow ? 'wrap' : 'line'}
    />
  )
  return (
    <CmsRow
      ref={row}
      title={<WholeText>{title}</WholeText>}
      description={
        <>
          <WholeText>{details}</WholeText>
          {isStatusBelow && (
            // The boards' line: the status inline, under the date.
            <Text type="body" className="mt-1 block">
              {status}
            </Text>
          )}
        </>
      }
      end={
        <HStack align="center" className="gap-3.5">
          {!isStatusBelow && status}
          {toAction(release, title, onRollback)}
        </HStack>
      }
    />
  )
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
            <ReleaseRow
              key={release.releaseId}
              release={release}
              releases={releases}
              onRollback={onRollback}
            />
          ))}
        </CmsList>
      )}
    </VStack>
  )
}
