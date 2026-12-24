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
import { MediaChangePanel } from './media-change-panel'
import {
  isBlocked,
  type PendingDocument,
  PendingDocuments,
  type PendingFinding,
  type PendingMedia,
  toDocumentId,
  toMediaId,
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
 * A change is chosen unless the owner took it out; one that appears later
 * (a new draft, a replaced file) is chosen too, and a blocked one never is.
 */
function useChoice(
  documents: readonly PendingDocument[],
  findings: readonly PendingFinding[],
  media: readonly PendingMedia[],
) {
  const [leftOut, setLeftOut] = useState<ReadonlySet<string>>(new Set())
  const selected = documents.filter(
    (document) =>
      !isBlocked(document, findings) && !leftOut.has(toDocumentId(document)),
  )
  const selectedMedia = media.filter((entry) => !leftOut.has(toMediaId(entry)))
  return {
    selected,
    selectedMedia,
    selectedIds: new Set([
      ...selected.map(toDocumentId),
      ...selectedMedia.map(toMediaId),
    ]),
    toggle: (id: string, isSelected: boolean) => {
      setLeftOut((current) => {
        const next = new Set(current)
        if (isSelected) {
          next.delete(id)
        } else {
          next.add(id)
        }
        return next
      })
    },
    toggleAll: (isSelected: boolean) => {
      setLeftOut(
        isSelected
          ? new Set()
          : new Set([...documents.map(toDocumentId), ...media.map(toMediaId)]),
      )
    },
  }
}

/** What the notice on top says: how many changes are ready, what is held back. */
function toReadyNotice(
  documents: readonly PendingDocument[],
  findings: readonly PendingFinding[],
  mediaCount: number,
) {
  const ready = documents.filter((document) => !isBlocked(document, findings))
  const blockedCount = documents.length - ready.length
  const warningCount = ready.reduce(
    (sum, document) => sum + toWarningCount(document, findings),
    0,
  )
  const notes = [
    ...(blockedCount === 0 ? [] : [COPY.heldBack(blockedCount)]),
    ...(warningCount === 0 ? [] : [COPY.toRead(String(warningCount))]),
  ].join(' ')
  return {
    readyCount: ready.length + mediaCount,
    notes: notes === '' ? undefined : notes,
  }
}

/** The release's options, with the replaced files chosen to go out. */
function withMedia(
  options: ReleaseOptions,
  media: readonly PendingMedia[],
): ReleaseOptions {
  return media.length === 0
    ? options
    : {
        ...options,
        media: media.map(({ mediaId, objectKey }) => ({ mediaId, objectKey })),
      }
}

export interface PublishPageProps {
  documents: readonly PendingDocument[]
  findings: readonly PendingFinding[]
  /** Replaced files waiting to go live, each a change of its own. */
  media?: readonly PendingMedia[]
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
  media = [],
  releases,
  violations,
  publishState,
  hasRolledBack,
  onPublish,
  onRollback,
}: PublishPageProps) {
  const { selected, selectedMedia, selectedIds, toggle, toggleAll } = useChoice(
    documents,
    findings,
    media,
  )
  const [openId, setOpenId] = useState<string | null>(null)
  const { readyCount, notes } = toReadyNotice(documents, findings, media.length)
  const hasChanges = documents.length + media.length > 0
  const opened = documents.find((document) => toDocumentId(document) === openId)
  const openedMedia = media.find((entry) => toMediaId(entry) === openId)
  // Its change is gone: the panel must not come back by itself if it returns.
  if (openId !== null && opened === undefined && openedMedia === undefined) {
    setOpenId(null)
  }
  const close = () => {
    setOpenId(null)
  }

  return (
    <>
      <CmsShellNotice>
        {hasChanges && (
          <CmsNotice
            tone={readyCount === 0 ? 'warn' : 'ok'}
            lead={COPY.ready(readyCount)}
          >
            {notes}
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
        media={media}
        selectedIds={selectedIds}
        openId={openId}
        onOpen={setOpenId}
        onToggle={toggle}
        onToggleAll={toggleAll}
      />
      {hasChanges && (
        <PublishForm
          // A release that went out starts the form again: a new note.
          key={toFormKey(publishState)}
          selectedCount={selected.length + selectedMedia.length}
          onPublish={(options) =>
            onPublish(
              selected.map(({ collection, key, revision }) => ({
                collection,
                key,
                revision,
              })),
              withMedia(options, selectedMedia),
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
          onClose={close}
        />
      )}
      {openedMedia !== undefined && (
        <MediaChangePanel media={openedMedia} onClose={close} />
      )}
    </>
  )
}
