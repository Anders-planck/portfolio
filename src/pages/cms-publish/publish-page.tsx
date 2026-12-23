import type { FunctionArgs } from 'convex/server'
import { useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import {
  type LiveViolation,
  LiveViolations,
} from '../../entities/release/live-violations'
import {
  PublishOutcomeBanner,
  type PublishState,
} from '../../entities/release/publish-outcome-banner'
import type { ReleaseOptions } from '../../entities/release/use-publish-selection'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsShellNotice } from '../../shared/ui/cms/cms-shell-notice'
import { DocumentPanel } from './document-panel'
import {
  isBlocked,
  type PendingDocument,
  PendingDocuments,
  type PendingFinding,
  toDocumentId,
  toWarningCount,
} from './pending-documents'
import { PublishForm } from './publish-form'
import { type ReleaseEntry, ReleaseList } from './release-list'

type Selection = FunctionArgs<typeof api.content.publish>['selection']

const COPY = CMS_PUBLISHING_MESSAGES.publish

/** A form per release that went out, so the next one starts with a clean note. */
function toFormKey(publishState: PublishState): string {
  return publishState.kind === 'answered' &&
    (publishState.outcome.status === 'published' ||
      publishState.outcome.status === 'scheduled')
    ? publishState.outcome.releaseId
    : 'form'
}

/**
 * A document is chosen unless the owner took it out; one that appears later
 * (a new draft) is chosen too, and a blocked one never is.
 */
function useChoice(
  documents: readonly PendingDocument[],
  findings: readonly PendingFinding[],
) {
  const [leftOut, setLeftOut] = useState<ReadonlySet<string>>(new Set())
  return {
    selected: documents.filter(
      (document) =>
        !isBlocked(document, findings) && !leftOut.has(toDocumentId(document)),
    ),
    toggle: (document: PendingDocument, isSelected: boolean) => {
      setLeftOut((current) => {
        const next = new Set(current)
        if (isSelected) {
          next.delete(toDocumentId(document))
        } else {
          next.add(toDocumentId(document))
        }
        return next
      })
    },
    toggleAll: (isSelected: boolean) => {
      setLeftOut(isSelected ? new Set() : new Set(documents.map(toDocumentId)))
    },
  }
}

export interface PublishPageProps {
  documents: readonly PendingDocument[]
  findings: readonly PendingFinding[]
  releases: readonly ReleaseEntry[]
  violations: readonly LiveViolation[]
  publishState: PublishState
  /** Whether the site was just taken back to an earlier release. */
  hasRolledBack: boolean
  onPublish: (selection: Selection, options: ReleaseOptions) => Promise<void>
  onRollback: (release: ReleaseEntry) => void
}

/**
 * `/cms/pubblica`: everything that goes live is decided here. What is
 * online but breaks a rule comes first, then the drafts to review and
 * choose, the release form, and the history of releases with the way back.
 * Props-driven: `CmsPublishPage` reads and sends.
 */
export function PublishPage({
  documents,
  findings,
  releases,
  violations,
  publishState,
  hasRolledBack,
  onPublish,
  onRollback,
}: PublishPageProps) {
  const { selected, toggle, toggleAll } = useChoice(documents, findings)
  const [openId, setOpenId] = useState<string | null>(null)
  const selectedIds = new Set(selected.map(toDocumentId))
  const readyCount = documents.filter(
    (document) => !isBlocked(document, findings),
  ).length
  const blockedCount = documents.length - readyCount
  const warningCount = documents
    .filter((document) => !isBlocked(document, findings))
    .reduce((sum, document) => sum + toWarningCount(document, findings), 0)
  const notes = [
    ...(blockedCount === 0 ? [] : [COPY.heldBack(blockedCount)]),
    ...(warningCount === 0 ? [] : [COPY.toRead(String(warningCount))]),
  ].join(' ')
  const opened = documents.find((document) => toDocumentId(document) === openId)
  // Its document is gone: the panel must not come back by itself if it returns.
  if (openId !== null && opened === undefined) {
    setOpenId(null)
  }

  return (
    <>
      <CmsShellNotice>
        {documents.length > 0 && (
          <CmsNotice
            tone={readyCount === 0 ? 'warn' : 'ok'}
            lead={COPY.ready(readyCount)}
          >
            {notes === '' ? undefined : notes}
          </CmsNotice>
        )}
      </CmsShellNotice>
      <CmsPageHeader
        title={COPY.title}
        description={COPY.description}
        // The boards keep the empty actions line, which adds its gap on phones.
        actions={<></>}
      />
      {hasRolledBack && (
        <CmsNotice tone="ok" lead={COPY.rollback.done}>
          {violations.length === 0
            ? undefined
            : COPY.rollback.violationsAfter(
                String(new Set(violations.map(toDocumentId)).size),
              )}
        </CmsNotice>
      )}
      <LiveViolations violations={violations} />
      <PendingDocuments
        documents={documents}
        findings={findings}
        selectedIds={selectedIds}
        openId={openId}
        onOpen={(document) => {
          setOpenId(toDocumentId(document))
        }}
        onToggle={toggle}
        onToggleAll={toggleAll}
      />
      {documents.length > 0 && (
        <PublishForm
          // A release that went out starts the form again: a new note.
          key={toFormKey(publishState)}
          selectedCount={selected.length}
          onPublish={(options) =>
            onPublish(
              selected.map(({ collection, key, revision }) => ({
                collection,
                key,
                revision,
              })),
              options,
            )
          }
        />
      )}
      <PublishOutcomeBanner publishState={publishState} />
      <ReleaseList releases={releases} onRollback={onRollback} />
      {opened !== undefined && (
        <DocumentPanel
          document={opened}
          findings={findings.filter(
            (finding) => toDocumentId(finding) === openId,
          )}
          onClose={() => {
            setOpenId(null)
          }}
        />
      )}
    </>
  )
}
