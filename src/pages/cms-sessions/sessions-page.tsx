import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Table, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import type { FunctionReturnType } from 'convex/server'
import { useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { ConfirmDialog } from '../../shared/ui/confirm-dialog'

export type OwnerSession = FunctionReturnType<
  typeof api.sessions.listSessions
>[number]

const COPY = CMS_AUDIT_MESSAGES.sessions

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
  // This browser's own session: ending it signs out, so it asks first.
  const [revoking, setRevoking] = useState<OwnerSession | null>(null)
  const columns: TableColumn<SessionRow>[] = [
    {
      key: 'started',
      header: COPY.columns.started,
      renderCell: ({ session }) => (
        <HStack gap={2} align="center">
          <Text>{formatCmsDateTime(session.createdAt)}</Text>
          {session.isCurrent && (
            <Token label={COPY.current} color="green" size="sm" />
          )}
        </HStack>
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
          clickAction={() => {
            if (session.isCurrent) {
              setRevoking(session)
              return Promise.resolve()
            }
            return onRevoke(session)
          }}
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
        <RevokeDialog
          kind="all"
          onConfirm={onRevokeAll}
          onClose={() => {
            setIsConfirming(false)
          }}
        />
      )}
      {revoking !== null && (
        <RevokeDialog
          kind="current"
          onConfirm={() => onRevoke(revoking)}
          onClose={() => {
            setRevoking(null)
          }}
        />
      )}
    </VStack>
  )
}

/** The question before ending every session, or this browser's own. */
function RevokeDialog({
  kind,
  onConfirm,
  onClose,
}: {
  kind: 'all' | 'current'
  onConfirm: () => Promise<void>
  onClose: () => void
}) {
  const isAll = kind === 'all'
  return (
    <ConfirmDialog
      title={isAll ? COPY.revokeAllTitle : COPY.revokeCurrentTitle}
      description={
        isAll ? COPY.revokeAllDescription : COPY.revokeCurrentDescription
      }
      confirmLabel={isAll ? COPY.confirm : COPY.revokeCurrentConfirm}
      cancelLabel={COPY.cancel}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  )
}
