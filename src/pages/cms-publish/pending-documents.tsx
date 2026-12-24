import { Button } from '@astryxdesign/core/Button'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { toKindName } from '../../entities/release/to-document-label'
import { WholeText } from '../../entities/release/whole-text'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import { CmsStatus } from '../../shared/ui/cms/cms-status'

type PendingChanges = FunctionReturnType<
  typeof api.publishing.getPendingChanges
>
export type PendingDocument = PendingChanges['documents'][number]
export type PendingFinding = PendingChanges['findings'][number]

const COPY = CMS_PUBLISHING_MESSAGES.publish.changes

/** A document the way the page keys it: its collection and key. */
export function toDocumentId(document: {
  collection: string
  key: string
}): string {
  return `${document.collection}/${document.key}`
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
    return toKindName(document.collection)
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
  /** Ids (`collection/key`) of the documents chosen for the release. */
  selectedIds: ReadonlySet<string>
  /** The document whose detail is open, if any. */
  openId: string | null
  onOpen: (document: PendingDocument) => void
  onToggle: (document: PendingDocument, isSelected: boolean) => void
  onToggleAll: (isSelected: boolean) => void
}

/**
 * Pubblica's review: every draft that differs from what is live, to choose
 * from (a blocked one cannot be chosen). Choosing is per document: a
 * document is published whole, as one version. A row opens its detail.
 */
export function PendingDocuments({
  documents,
  findings,
  selectedIds,
  openId,
  onOpen,
  onToggle,
  onToggleAll,
}: PendingDocumentsProps) {
  if (documents.length === 0) {
    return <CmsEmpty title={COPY.empty} />
  }
  const choosable = documents.filter(
    (document) => !isBlocked(document, findings),
  )
  const areAllChosen =
    choosable.length > 0 &&
    choosable.every((document) => selectedIds.has(toDocumentId(document)))
  return (
    <VStack gap={3}>
      <HStack justify="between" align="center" className="gap-2.5">
        <Heading level={3} accessibilityLevel={2}>
          {COPY.title(String(documents.length))}
        </Heading>
        <Button
          size="sm"
          label={areAllChosen ? COPY.selectNone : COPY.selectAll}
          isDisabled={choosable.length === 0}
          onClick={() => {
            onToggleAll(!areAllChosen)
          }}
        />
      </HStack>
      <CmsList label={COPY.title(String(documents.length))}>
        {documents.map((document) => {
          const id = toDocumentId(document)
          const blocked = isBlocked(document, findings)
          return (
            <CmsRow
              key={id}
              lead={
                // The board's 22px column for the box.
                <HStack className="w-5.5">
                  <CheckboxInput
                    label={COPY.select(document.title)}
                    isLabelHidden
                    // Under a finger the box is 44px tall: the tick stays in
                    // the middle of the row, not at its top.
                    className="flex flex-col justify-center"
                    value={selectedIds.has(id) && !blocked}
                    isDisabled={blocked}
                    onChange={(checked) => {
                      onToggle(document, checked)
                    }}
                  />
                </HStack>
              }
              // The board's rows are 68px: 6px above and below the two lines.
              title={
                <WholeText>
                  <VStack className="pt-1.5">{document.title}</VStack>
                </WholeText>
              }
              description={
                <VStack className="pb-1.5">
                  {toDocumentSummary(
                    document,
                    blocked,
                    toWarningCount(document, findings),
                  )}
                </VStack>
              }
              end={<CmsStatus {...toDocumentStatus(document, blocked)} />}
              hasChevron={false}
              isSelected={openId === id}
              onClick={() => {
                onOpen(document)
              }}
            />
          )
        })}
      </CmsList>
    </VStack>
  )
}
