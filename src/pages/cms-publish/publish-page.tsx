import { Banner } from '@astryxdesign/core/Banner'
import { Divider } from '@astryxdesign/core/Divider'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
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
import {
  isBlocked,
  type PendingDocument,
  PendingDocuments,
  type PendingFinding,
  toDocumentId,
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
  // A document is chosen unless the owner took it out; one that appears
  // later (a new draft) is chosen too, and a blocked one never is.
  const [leftOut, setLeftOut] = useState<ReadonlySet<string>>(new Set())
  const choosable = documents.filter(
    (document) => !isBlocked(document, findings),
  )
  const selected = choosable.filter(
    (document) => !leftOut.has(toDocumentId(document)),
  )
  const selectedIds = new Set(selected.map(toDocumentId))

  return (
    <VStack gap={6}>
      <VStack gap={2}>
        <Heading level={1}>{COPY.title}</Heading>
        <Text type="body" as="p">
          {COPY.description}
        </Text>
      </VStack>
      {hasRolledBack && (
        <Banner
          status="success"
          title={COPY.rollback.done}
          {...(violations.length > 0
            ? {
                description: COPY.rollback.violationsAfter(
                  String(new Set(violations.map(toDocumentId)).size),
                ),
              }
            : {})}
        />
      )}
      <LiveViolations violations={violations} />
      <PendingDocuments
        documents={documents}
        findings={findings}
        selectedIds={selectedIds}
        onToggle={(document, isSelected) => {
          setLeftOut((current) => {
            const next = new Set(current)
            if (isSelected) {
              next.delete(toDocumentId(document))
            } else {
              next.add(toDocumentId(document))
            }
            return next
          })
        }}
        onToggleAll={(isSelected) => {
          setLeftOut(
            isSelected ? new Set() : new Set(documents.map(toDocumentId)),
          )
        }}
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
      <Divider />
      <ReleaseList releases={releases} onRollback={onRollback} />
    </VStack>
  )
}
