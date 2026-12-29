import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import type { FunctionReturnType } from 'convex/server'
import { useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import { formatCmsDateTime } from '../../entities/release/format-cms-date-time'
import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { toInitials } from '../../shared/text/to-initials'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsOfflineNote } from '../../shared/ui/cms/cms-offline-note'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import { useIsOnline } from '../../shared/ui/cms/use-is-online'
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
  return (
    <>
      <CmsPageHeader
        title={COPY.title}
        description={COPY.description}
        actions={
          <Button
            label={COPY.revokeAll}
            isDisabled={sessions.length === 0}
            onClick={() => {
              setIsConfirming(true)
            }}
          />
        }
      />
      <OwnerCard owner={owner} />
      {hasFailed && <CmsNotice tone="err">{COPY.failed}</CmsNotice>}
      <VStack gap={3}>
        <Heading level={3} accessibilityLevel={2}>
          {COPY.label}
        </Heading>
        {sessions.length === 0 ? (
          <CmsEmpty title={COPY.empty} />
        ) : (
          <CmsList label={COPY.label}>
            {sessions.map((session) => (
              <CmsRow
                key={session.sessionId}
                title={
                  <>
                    {COPY.started(formatCmsDateTime(session.createdAt))}
                    {session.isCurrent && (
                      <>
                        {' '}
                        <Token label={COPY.current} color="green" size="sm" />
                      </>
                    )}
                  </>
                }
                description={COPY.lastActive(
                  formatCmsDateTime(session.lastRefreshedAt),
                )}
                end={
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
                }
              />
            ))}
          </CmsList>
        )}
      </VStack>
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
    </>
  )
}

/** The one account that can enter. */
function OwnerCard({ owner }: Pick<SessionsPageProps, 'owner'>) {
  return (
    <HStack align="center" className="bg-muted gap-3 rounded-lg p-4">
      <HStack
        align="center"
        justify="center"
        aria-hidden="true"
        className="bg-accent-bg size-9 shrink-0 rounded-full"
      >
        <Text type="body" size="sm" weight="bold" className="text-on-accent">
          {toInitials(owner.name)}
        </Text>
      </HStack>
      <VStack className="min-w-0">
        <Text type="body" weight="semibold">
          {`${owner.name} (@${owner.login})`}
        </Text>
        <Text type="supporting" color="secondary">
          {COPY.owner.description}
        </Text>
      </VStack>
    </HStack>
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
  const isOnline = useIsOnline()
  return (
    <ConfirmDialog
      title={isAll ? COPY.revokeAllTitle : COPY.revokeCurrentTitle}
      description={
        isAll ? COPY.revokeAllDescription : COPY.revokeCurrentDescription
      }
      confirmLabel={isAll ? COPY.confirm : COPY.revokeCurrentConfirm}
      cancelLabel={COPY.cancel}
      isDestructive
      isConfirmDisabled={!isOnline}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      <CmsOfflineNote isOnline={isOnline} action="sessions" />
    </ConfirmDialog>
  )
}
