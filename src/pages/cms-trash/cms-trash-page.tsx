import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
import { type TrashNotice, TrashPage } from './trash-page'

const TRASH_QUERY_OPTIONS = convexQueryOptions(api.trash.listTrash, {})
const MEDIA_QUERY_OPTIONS = convexQueryOptions(api.media.listDeletedMedia, {})

/** `/cms/cestino` on the owner's Convex functions. */
export function CmsTrashPage() {
  const entries = useQuery(TRASH_QUERY_OPTIONS)
  const media = useQuery(MEDIA_QUERY_OPTIONS)
  const restore = useMutation(api.trash.restore)
  const restoreMedia = useMutation(api.media.restoreMedia)
  const deleteForever = useMutation(api.trash.deleteForever)
  const deleteMediaForever = useMutation(api.media.deleteMediaForever)
  const [notice, setNotice] = useState<TrashNotice>({ kind: 'none' })

  const answer = async (
    outcome: Promise<Extract<TrashNotice, { kind: 'answered' }>['outcome']>,
  ) => {
    try {
      setNotice({ kind: 'answered', outcome: await outcome })
    } catch {
      setNotice({ kind: 'failed' })
    }
  }
  if (entries.isError || media.isError) {
    return (
      <CmsNotice tone="err">{CMS_PUBLISHING_MESSAGES.loadFailed}</CmsNotice>
    )
  }
  if (entries.isPending || media.isPending) {
    return <CmsLoading />
  }
  return (
    <TrashPage
      entries={entries.data}
      media={media.data}
      notice={notice}
      onRestore={(entry) => answer(restore({ trashId: entry.trashId }))}
      onRestoreMedia={(file) =>
        answer(
          restoreMedia({ mediaId: file.mediaId }).then((outcome) =>
            outcome.kind === 'restored' ? { kind: 'media-restored' } : outcome,
          ),
        )
      }
      // Gone already (another tab) is what was asked: the row leaves.
      onDeleteForever={(entry) => deleteForever({ trashId: entry.trashId })}
      onDeleteMediaForever={(file) =>
        deleteMediaForever({ mediaId: file.mediaId })
      }
    />
  )
}
