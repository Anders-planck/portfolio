import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Stack'
import { Token } from '@astryxdesign/core/Token'

import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import type { VersionEntry } from './history-page'

const COPY = CMS_PUBLISHING_MESSAGES.history.versions

export interface VersionsListProps {
  /** The document's name, to name the list. */
  name: string
  versions: readonly VersionEntry[]
  /** There are older versions than the ones listed. */
  hasMore: boolean
  onLoadMore: () => void
  selectedId: string | null
  onSelect: (version: VersionEntry) => void
}

/** A version's two lines: when and what, or that it is the initial one. */
function toVersionLines({ kind, createdAt, note, changeCount }: VersionEntry) {
  const when = formatCmsDateTime(createdAt)
  if (kind === 'initial') {
    return { title: COPY.initial, description: COPY.initialWhen(when) }
  }
  const named =
    kind === 'never-online'
      ? COPY.failedSchedule
      : note === null || note === ''
        ? COPY.noNote
        : note
  return {
    title: when,
    description: `${named} · ${COPY.changes(String(changeCount))}`,
  }
}

/** Online now, or never online; nothing for the others. */
function toVersionBadge({ isLive, kind }: VersionEntry) {
  if (isLive) {
    return <Token label={COPY.live} color="green" size="sm" />
  }
  return kind === 'never-online' ? (
    <Token label={COPY.neverOnline} color="default" size="sm" />
  ) : undefined
}

/** The versions of one document, newest first. */
export function VersionsList({
  name,
  versions,
  hasMore,
  onLoadMore,
  selectedId,
  onSelect,
}: VersionsListProps) {
  if (versions.length === 0) {
    return <CmsEmpty title={COPY.empty} />
  }
  return (
    <VStack className="items-start gap-4.5 [&>ul]:self-stretch">
      <CmsList label={COPY.label(name)}>
        {versions.map((version) => (
          <CmsRow
            key={version.versionId}
            {...toVersionLines(version)}
            end={toVersionBadge(version)}
            hasChevron={false}
            isSelected={version.versionId === selectedId}
            onClick={() => {
              onSelect(version)
            }}
          />
        ))}
      </CmsList>
      {hasMore && <Button label={COPY.loadMore} onClick={onLoadMore} />}
    </VStack>
  )
}
