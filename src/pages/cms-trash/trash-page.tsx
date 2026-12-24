import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { FunctionReturnType } from 'convex/server'
import { useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsNotice, type CmsNoticeTone } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'
import { useRemoval } from '../../shared/ui/cms/use-removal'
import {
  DeleteForeverDialog,
  type DeleteForeverOutcome,
} from './delete-forever-dialog'

export type TrashEntry = FunctionReturnType<typeof api.trash.listTrash>[number]
export type DeletedMedia = FunctionReturnType<
  typeof api.media.listDeletedMedia
>[number]
export type TrashRestoreOutcome = FunctionReturnType<typeof api.trash.restore>

/** What the last restore did: nothing yet, an answer, or no answer. */
export type TrashNotice =
  | { kind: 'none' }
  | {
      kind: 'answered'
      outcome: TrashRestoreOutcome | { kind: 'media-restored' }
    }
  | { kind: 'failed' }

const COPY = CMS_PUBLISHING_MESSAGES.trash

export interface TrashPageProps {
  entries: readonly TrashEntry[]
  media: readonly DeletedMedia[]
  notice: TrashNotice
  onRestore: (entry: TrashEntry) => Promise<void>
  onRestoreMedia: (media: DeletedMedia) => Promise<void>
  onDeleteForever: (entry: TrashEntry) => Promise<DeleteForeverOutcome>
  onDeleteMediaForever: (media: DeletedMedia) => Promise<DeleteForeverOutcome>
}

/** A row of the list: a deleted draft or a deleted media, as it reads. */
interface TrashRowView {
  id: string
  title: string
  kind: string
  deletedAt: number
  restore: () => Promise<void>
  deleteForever: () => Promise<DeleteForeverOutcome>
}

/** Drafts and media in one list, the latest deletion first. */
function toRows({
  entries,
  media,
  onRestore,
  onRestoreMedia,
  onDeleteForever,
  onDeleteMediaForever,
}: TrashPageProps): TrashRowView[] {
  return [
    ...entries.map((entry) => ({
      id: entry.trashId,
      title: entry.title === '' ? entry.key : entry.title,
      kind: CMS_PUBLISHING_MESSAGES.collections[entry.collection],
      deletedAt: entry.deletedAt,
      restore: () => onRestore(entry),
      deleteForever: () => onDeleteForever(entry),
    })),
    ...media.map((file) => ({
      id: file.mediaId,
      title: file.fileName,
      kind: COPY.media,
      deletedAt: file.deletedAt,
      restore: () => onRestoreMedia(file),
      deleteForever: () => onDeleteMediaForever(file),
    })),
  ].sort((first, second) => second.deletedAt - first.deletedAt)
}

function toNoticeView(notice: Exclude<TrashNotice, { kind: 'none' }>): {
  tone: CmsNoticeTone
  lead?: string
  text?: string
} {
  if (notice.kind === 'failed') {
    return { tone: 'err', text: COPY.outcomes.failed }
  }
  const { outcome } = notice
  switch (outcome.kind) {
    case 'restored':
      return { tone: 'ok', text: COPY.outcomes.restored }
    case 'media-restored':
      return { tone: 'ok', lead: COPY.outcomes.mediaRestored }
    case 'slug-taken':
      return { tone: 'err', ...COPY.outcomes.slugTaken(outcome.slug) }
    default:
      return { tone: 'err', text: COPY.outcomes[outcome.kind] }
  }
}

/**
 * `/cms/cestino`: the drafts that were deleted, kept whole. Restoring one
 * puts it back as a draft (never online by itself) unless its address is
 * taken again or the limit of documents is reached; then it says so.
 */
export function TrashPage(props: TrashPageProps) {
  const notice =
    props.notice.kind === 'none' ? null : toNoticeView(props.notice)
  const rows = toRows(props)
  const [asked, setAsked] = useState<TrashRowView | null>(null)
  // Focus goes back to the row's button, or to its neighbour once it is gone.
  const removal = useRemoval(() => {
    setAsked(null)
  })
  return (
    <>
      <CmsPageHeader
        title={COPY.title}
        description={COPY.description}
        // The boards keep the empty actions line, which adds its gap on phones.
        actions={<></>}
      />
      {notice !== null && (
        <CmsNotice tone={notice.tone} isTopAligned lead={notice.lead}>
          {notice.text}
        </CmsNotice>
      )}
      {rows.length === 0 ? (
        <EmptyTrash />
      ) : (
        <CmsList label={COPY.label}>
          {rows.map((row) => (
            <CmsRow
              key={row.id}
              title={row.title}
              description={COPY.deletedAt(
                row.kind,
                formatCmsDateTime(row.deletedAt),
              )}
              end={
                <HStack gap={2} align="center">
                  <DeleteForeverButton
                    title={row.title}
                    onClick={() => {
                      removal.rememberRow()
                      removal.ask()
                      setAsked(row)
                    }}
                  />
                  <Button
                    size="sm"
                    label={COPY.restoreFor(row.title)}
                    clickAction={row.restore}
                  >
                    {COPY.restore}
                  </Button>
                </HStack>
              }
            />
          ))}
        </CmsList>
      )}
      {asked !== null && (
        <DeleteForeverDialog
          title={asked.title}
          onDelete={asked.deleteForever}
          onClose={() => {
            setAsked(null)
            removal.cancel()
          }}
          onDeleted={removal.finish}
        />
      )}
    </>
  )
}

/** Red, beside «Ripristina»: a word on the computer, a bin on the phone. */
function DeleteForeverButton({
  title,
  onClick,
}: {
  title: string
  onClick: () => void
}) {
  const isPhone = useIsPhoneCms()
  return isPhone ? (
    <Button
      isIconOnly
      className="text-(--color-error)!"
      icon={<CmsIcon name="trash" size="md" />}
      label={COPY.deleteForeverFor(title)}
      onClick={onClick}
    />
  ) : (
    <Button
      size="sm"
      className="text-(--color-error)!"
      label={COPY.deleteForeverFor(title)}
      onClick={onClick}
    >
      {COPY.deleteForever}
    </Button>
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
