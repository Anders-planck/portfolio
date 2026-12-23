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

/** `/cms/cestino` on the owner's Convex functions. */
export function CmsTrashPage() {
  const entries = useQuery(TRASH_QUERY_OPTIONS)
  const restore = useMutation(api.trash.restore)
  const [notice, setNotice] = useState<TrashNotice>({ kind: 'none' })

  if (entries.isError) {
    return (
      <CmsNotice tone="err">{CMS_PUBLISHING_MESSAGES.loadFailed}</CmsNotice>
    )
  }
  if (entries.isPending) {
    return <CmsLoading />
  }
  return (
    <TrashPage
      entries={entries.data}
      notice={notice}
      onRestore={async (entry) => {
        try {
          const outcome = await restore({ trashId: entry.trashId })
          setNotice({ kind: 'answered', outcome: outcome.kind })
        } catch {
          setNotice({ kind: 'failed' })
        }
      }}
    />
  )
}
