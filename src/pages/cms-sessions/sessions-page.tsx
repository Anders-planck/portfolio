import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Table, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import type { FunctionReturnType } from 'convex/server'
import { useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { ConfirmDialog } from '../../shared/ui/confirm-dialog'

export type OwnerSession = FunctionReturnType<
  typeof api.sessions.listSessions
>[number]

const COPY = CMS_PUBLISHING_MESSAGES.sessions

export interface SessionsPageProps {
  owner: { name: string; login: string }
  sessions: readonly OwnerSession[]
  /** Whether the last attempt to end a session failed. */
  hasFailed: boolean
  onRevoke: (session: OwnerSession) => Promise<void>
  onRevokeAll: () => Promise<void>
}

interface SessionRow extends Record<string, unknown> {
  id: string
  session: OwnerSession
}

/**
 * `/cms/sessioni` (Accessi): the one account that can enter, and the
 * browsers it is signed in on, each of which can be ended. Ending all of
 * them also ends this one, so it asks first.
 */
export function SessionsPage({
  owner,
  sessions,
  hasFailed,
  onRevoke,
  onRevokeAll,
}: SessionsPageProps) {
  const [isConfirming, setIsConfirming] = useState(false)
  const columns: TableColumn<SessionRow>[] = [
    {
      key: 'started',
      header: COPY.columns.started,
      renderCell: ({ session }) => (
        <Text>
          {formatCmsDateTime(session.createdAt)}
          {session.isCurrent && ' · '}
          {session.isCurrent && (
            <Token label={COPY.current} color="green" size="sm" />
          )}
        </Text>
      ),
    },
    {
      key: 'lastActive',
      header: COPY.columns.lastActive,
      renderCell: ({ session }) => formatCmsDateTime(session.lastRefreshedAt),
    },
    {
      key: 'action',
      header: COPY.columns.action,
      renderCell: ({ session }) => (
        <Button
          size="sm"
          label={COPY.revokeFor(formatCmsDateTime(session.createdAt))}
          clickAction={() => onRevoke(session)}
        >
          {COPY.revoke}
        </Button>
      ),
    },
  ]
  return (
    <VStack gap={6}>
      <VStack gap={2}>
        <Heading level={1}>{COPY.title}</Heading>
        <Text type="body" as="p">
          {COPY.description}
        </Text>
      </VStack>
      <VStack gap={1}>
        <Heading level={2}>{COPY.owner.title}</Heading>
        <Text type="body">
          {COPY.owner.description(owner.name, owner.login)}
        </Text>
      </VStack>
      {hasFailed && <Banner status="error" title={COPY.failed} />}
      <Table
        data={sessions.map((session) => ({
          id: session.sessionId,
          session,
        }))}
        columns={columns}
        idKey="id"
        emptyState={<Text color="secondary">{COPY.empty}</Text>}
      />
      <Button
        label={COPY.revokeAll}
        variant="destructive"
        isDisabled={sessions.length === 0}
        onClick={() => {
          setIsConfirming(true)
        }}
      />
      {isConfirming && (
        <ConfirmDialog
          title={COPY.revokeAllTitle}
          description={COPY.revokeAllDescription}
          confirmLabel={COPY.confirm}
          cancelLabel={COPY.cancel}
          onConfirm={onRevokeAll}
          onClose={() => {
            setIsConfirming(false)
          }}
        />
      )}
    </VStack>
  )
}
