import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { toKindName } from '../../entities/release/to-document-label'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsList } from '../../shared/ui/cms/cms-list'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import { ChangeRow } from './change-row'

type PendingChanges = FunctionReturnType<
  typeof api.publishing.getPendingChanges
>
export type PendingDocument = PendingChanges['documents'][number]
export type PendingFinding = PendingChanges['findings'][number]
export type PendingMedia = PendingChanges['media'][number]

const COPY = CMS_PUBLISHING_MESSAGES.publish.changes

/** A document the way the page keys it: its collection and key. */
export function toDocumentId(document: {
  collection: string
  key: string
}): string {
  return `${document.collection}/${document.key}`
}

/** A replaced file the way the page keys it, beside the documents. */
export function toMediaId(media: Pick<PendingMedia, 'mediaId'>): string {
  return `media/${media.mediaId}`
}

/** How many of the rules only warn about this document. */
export function toWarningCount(
  document: PendingDocument,
  findings: readonly PendingFinding[],
): number {
  return findings.filter(
    (finding) =>
      finding.severity === 'warn' &&
      toDocumentId(finding) === toDocumentId(document),
  ).length
}

/** Whether a rule blocks the document: publishing it would be refused. */
export function isBlocked(
  document: PendingDocument,
  findings: readonly PendingFinding[],
): boolean {
  return findings.some(
    (finding) =>
      finding.severity === 'block' &&
      toDocumentId(finding) === toDocumentId(document),
  )
}

/**
 * A document's second line: its kind, how many fields change, and the one
 * language they are all in when it is not the site's first.
 */
export function toDocumentSummary(
  document: PendingDocument,
  blocked: boolean,
  warningCount: number,
): string {
  const locales = new Set(
    document.changes.flatMap((change) => change.locale ?? []),
  )
  const [only] = locales
  if (document.change === 'removal') {
    return `${toKindName(document.collection)} · ${COPY.leavesFrom(document.collection)}`
  }
  return [
    toKindName(document.collection),
    // The status of a blocked document no longer says it is new.
    ...(blocked && document.change === 'new' ? [COPY.neverPublished] : []),
    COPY.fieldCount(String(document.changes.length)),
    ...(locales.size === 1 && only !== undefined && only !== 'it'
      ? [CMS_PUBLISHING_MESSAGES.localeNames[only]]
      : []),
    ...(warningCount === 0
      ? []
      : [
          CMS_PUBLISHING_MESSAGES.publish.releases.warnings(
            String(warningCount),
          ),
        ]),
  ].join(' · ')
}

export function toDocumentStatus(document: PendingDocument, blocked: boolean) {
  if (blocked) {
    return { tone: 'err', color: 'red', label: COPY.blocked } as const
  }
  switch (document.change) {
    case 'removal':
      return { tone: 'info', color: 'blue', label: COPY.isRemoval } as const
    case 'new':
      return { tone: 'ok', color: 'green', label: COPY.isNew } as const
    case 'edited':
      return { tone: 'info', color: 'blue', label: COPY.isChanged } as const
  }
}

export interface PendingDocumentsProps {
  documents: readonly PendingDocument[]
  findings: readonly PendingFinding[]
  /** Replaced files: listed before the blocked documents (PubblicaMedia). */
  media?: readonly PendingMedia[]
  /** Ids (`collection/key`, `media/id`) of the changes chosen for the release. */
  selectedIds: ReadonlySet<string>
  /** The change whose detail is open, if any. */
  openId: string | null
  onOpen: (id: string) => void
  onToggle: (id: string, isSelected: boolean) => void
  onToggleAll: (isSelected: boolean) => void
}

/**
 * Pubblica's review: every draft that differs from what is live, and each
 * replaced file, to choose from (a blocked one cannot be chosen). Choosing
 * is per document: a document is published whole, as one version. A row
 * opens its detail.
 */
export function PendingDocuments({
  documents,
  findings,
  media = [],
  selectedIds,
  openId,
  onOpen,
  onToggle,
  onToggleAll,
}: PendingDocumentsProps) {
  const count = documents.length + media.length
  if (count === 0) {
    return <CmsEmpty title={COPY.empty} />
  }
  const choosableIds = [
    ...documents
      .filter((document) => !isBlocked(document, findings))
      .map(toDocumentId),
    ...media.map(toMediaId),
  ]
  const areAllChosen =
    choosableIds.length > 0 && choosableIds.every((id) => selectedIds.has(id))
  const documentRows = documents.map((document) => {
    const id = toDocumentId(document)
    const blocked = isBlocked(document, findings)
    return {
      blocked,
      row: (
        <ChangeRow
          key={id}
          id={id}
          title={document.title}
          description={toDocumentSummary(
            document,
            blocked,
            toWarningCount(document, findings),
          )}
          status={toDocumentStatus(document, blocked)}
          isBlocked={blocked}
          isSelected={selectedIds.has(id)}
          isOpen={openId === id}
          onOpen={onOpen}
          onToggle={onToggle}
        />
      ),
    }
  })
  const mediaRows = media.map((entry) => {
    const id = toMediaId(entry)
    return (
      <ChangeRow
        key={id}
        id={id}
        title={entry.fileName}
        description={COPY.replacedFile}
        status={{ tone: 'info', label: COPY.isChanged }}
        isBlocked={false}
        isSelected={selectedIds.has(id)}
        isOpen={openId === id}
        onOpen={onOpen}
        onToggle={onToggle}
      />
    )
  })
  const blockedAt = documentRows.findIndex(({ blocked }) => blocked)
  const firstBlocked = blockedAt === -1 ? documentRows.length : blockedAt
  return (
    <VStack gap={3}>
      <HStack justify="between" align="center" className="gap-2.5">
        <Heading level={3} accessibilityLevel={2}>
          {COPY.title(String(count))}
        </Heading>
        <Button
          size="sm"
          label={areAllChosen ? COPY.selectNone : COPY.selectAll}
          isDisabled={choosableIds.length === 0}
          onClick={() => {
            onToggleAll(!areAllChosen)
          }}
        />
      </HStack>
      <CmsList label={COPY.title(String(count))}>
        {documentRows.slice(0, firstBlocked).map(({ row }) => row)}
        {mediaRows}
        {documentRows.slice(firstBlocked).map(({ row }) => row)}
      </CmsList>
    </VStack>
  )
}
