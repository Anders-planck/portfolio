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
    // Kept whole: the panel's body would squeeze the list to make it fit.
    <VStack className="shrink-0 items-start gap-4.5 [&>ul]:self-stretch">
      <CmsList label={COPY.label(name)}>
        {versions.map((version) => (
          <CmsRow
            key={version.versionId}
            title={formatCmsDateTime(version.createdAt)}
            description={`${version.note === null || version.note === '' ? COPY.noNote : version.note} · ${COPY.changes(String(version.changeCount))}`}
            end={
              version.isLive ? (
                <Token label={COPY.live} color="green" size="sm" />
              ) : undefined
            }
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
