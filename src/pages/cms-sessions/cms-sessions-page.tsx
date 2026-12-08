import { Banner } from '@astryxdesign/core/Banner'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { SessionsPage } from './sessions-page'

const SESSIONS_QUERY_OPTIONS = convexQueryOptions(api.sessions.listSessions, {})
const VIEWER_QUERY_OPTIONS = convexQueryOptions(api.users.getViewer, {})

/** `/cms/sessioni` on the owner's Convex functions. */
export function CmsSessionsPage() {
  const sessions = useQuery(SESSIONS_QUERY_OPTIONS)
  const viewer = useQuery(VIEWER_QUERY_OPTIONS)
  const revokeSession = useMutation(api.sessions.revokeSession)
  const revokeAllSessions = useMutation(api.sessions.revokeAllSessions)
  const [hasFailed, setHasFailed] = useState(false)

  if (sessions.isError || viewer.isError) {
    return <Banner status="error" title={CMS_PUBLISHING_MESSAGES.loadFailed} />
  }
  if (
    sessions.isPending ||
    viewer.isPending ||
    viewer.data.status !== 'owner'
  ) {
    return (
      <Text type="body" role="status">
        {CMS_PUBLISHING_MESSAGES.loading}
      </Text>
    )
  }
  return (
    <SessionsPage
      owner={viewer.data}
      sessions={sessions.data}
      hasFailed={hasFailed}
      onRevoke={async (session) => {
        setHasFailed(false)
        try {
          await revokeSession({ sessionId: session.sessionId })
        } catch {
          setHasFailed(true)
        }
      }}
      onRevokeAll={async () => {
        try {
          await revokeAllSessions({})
        } catch {
          setHasFailed(true)
        }
      }}
    />
  )
}
