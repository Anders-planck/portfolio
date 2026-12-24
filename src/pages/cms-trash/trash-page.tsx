import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'

export type TrashEntry = FunctionReturnType<typeof api.trash.listTrash>[number]
export type DeletedMedia = FunctionReturnType<
  typeof api.media.listDeletedMedia
>[number]
export type TrashRestoreOutcome = FunctionReturnType<typeof api.trash.restore>

/** What the last restore did: nothing yet, an answer, or no answer. */
export type TrashNotice =
  | { kind: 'none' }
  | { kind: 'answered'; outcome: TrashRestoreOutcome['kind'] }
  | { kind: 'failed' }

const COPY = CMS_PUBLISHING_MESSAGES.trash

export interface TrashPageProps {
  entries: readonly TrashEntry[]
  media: readonly DeletedMedia[]
  notice: TrashNotice
  onRestore: (entry: TrashEntry) => Promise<void>
  onRestoreMedia: (media: DeletedMedia) => Promise<void>
}

/** A row of the list: a deleted draft or a deleted media, as it reads. */
interface TrashRowView {
  id: string
  title: string
  kind: string
  deletedAt: number
  restore: () => Promise<void>
}

/** Drafts and media in one list, the latest deletion first. */
function toRows({
  entries,
  media,
  onRestore,
  onRestoreMedia,
}: TrashPageProps): TrashRowView[] {
  return [
    ...entries.map((entry) => ({
      id: entry.trashId,
      title: entry.title === '' ? entry.key : entry.title,
      kind: CMS_PUBLISHING_MESSAGES.collections[entry.collection],
      deletedAt: entry.deletedAt,
      restore: () => onRestore(entry),
    })),
    ...media.map((file) => ({
      id: file.mediaId,
      title: file.fileName,
      kind: COPY.media,
      deletedAt: file.deletedAt,
      restore: () => onRestoreMedia(file),
    })),
  ].sort((first, second) => second.deletedAt - first.deletedAt)
}

function toNoticeText(notice: Exclude<TrashNotice, { kind: 'none' }>) {
  return notice.kind === 'failed'
    ? COPY.outcomes.failed
    : COPY.outcomes[notice.outcome]
}

/**
 * `/cms/cestino`: the drafts that were deleted, kept whole. Restoring one
 * puts it back as a draft (never online by itself) unless its address is
 * taken again or the limit of documents is reached; then it says so.
 */
export function TrashPage(props: TrashPageProps) {
  const { notice } = props
  const rows = toRows(props)
  return (
    <>
      <CmsPageHeader
        title={COPY.title}
        description={COPY.description}
        // The boards keep the empty actions line, which adds its gap on phones.
        actions={<></>}
      />
      {notice.kind !== 'none' && (
        <CmsNotice
          tone={
            notice.kind === 'answered' && notice.outcome === 'restored'
              ? 'ok'
              : 'err'
          }
        >
          {toNoticeText(notice)}
        </CmsNotice>
      )}
      {rows.length === 0 ? (
        <EmptyTrash />
      ) : (
        <CmsList label={COPY.label}>
          {rows.map(({ id, title, kind, deletedAt, restore }) => {
            return (
              <CmsRow
                key={id}
                title={title}
                description={COPY.deletedAt(kind, formatCmsDateTime(deletedAt))}
                end={
                  <Button
                    size="sm"
                    label={COPY.restoreFor(title)}
                    clickAction={restore}
                  >
                    {COPY.restore}
                  </Button>
                }
              />
            )
          })}
        </CmsList>
      )}
    </>
  )
}

/** The boards draw the empty trash across the whole surface, with no box. */
function EmptyTrash() {
  return (
    <VStack
      align="center"
      justify="center"
      className="flex-1 gap-2.5 px-5 py-15 text-center"
    >
      <HStack
        align="center"
        justify="center"
        className="bg-muted size-14 rounded-full [&_svg]:size-6"
      >
        <CmsIcon name="check" size="md" />
      </HStack>
      <Heading level={2}>{COPY.empty}</Heading>
      <Text type="body" color="secondary" as="p" className="max-w-86">
        {COPY.emptyDescription}
      </Text>
    </VStack>
  )
}
