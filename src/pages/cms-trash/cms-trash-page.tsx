import { Banner } from '@astryxdesign/core/Banner'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { type TrashNotice, TrashPage } from './trash-page'

const TRASH_QUERY_OPTIONS = convexQueryOptions(api.trash.listTrash, {})

/** `/cms/cestino` on the owner's Convex functions. */
export function CmsTrashPage() {
  const entries = useQuery(TRASH_QUERY_OPTIONS)
  const restore = useMutation(api.trash.restore)
  const [notice, setNotice] = useState<TrashNotice>({ kind: 'none' })

  if (entries.isError) {
    return <Banner status="error" title={CMS_PUBLISHING_MESSAGES.loadFailed} />
  }
  if (entries.isPending) {
    return (
      <Text type="body" role="status">
        {CMS_PUBLISHING_MESSAGES.loading}
      </Text>
    )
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
