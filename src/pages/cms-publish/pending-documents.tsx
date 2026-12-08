import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { Collapsible } from '@astryxdesign/core/Collapsible'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import type { FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'
import { DraftChecks } from '../../entities/release/draft-checks'
import { FieldChanges } from '../../entities/release/field-changes'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'

type PendingChanges = FunctionReturnType<
  typeof api.publishing.getPendingChanges
>
export type PendingDocument = PendingChanges['documents'][number]
export type PendingFinding = PendingChanges['findings'][number]

const COPY = CMS_PUBLISHING_MESSAGES.publish.changes
const CHECKS_COPY = CMS_PUBLISHING_MESSAGES.publish.checks

/** A document the way the page keys it: its collection and key. */
export function toDocumentId(document: {
  collection: string
  key: string
}): string {
  return `${document.collection}/${document.key}`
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

export interface PendingDocumentsProps {
  documents: readonly PendingDocument[]
  findings: readonly PendingFinding[]
  /** Ids (`collection/key`) of the documents chosen for the release. */
  selectedIds: ReadonlySet<string>
  onToggle: (document: PendingDocument, isSelected: boolean) => void
  onToggleAll: (isSelected: boolean) => void
}

/**
 * Pubblica's review: every draft that differs from what is live, to choose
 * from (a blocked one cannot be chosen), each with what changes field by
 * field and the rules' findings on it. Choosing is per document: a document
 * is published whole, as one version.
 */
export function PendingDocuments({
  documents,
  findings,
  selectedIds,
  onToggle,
  onToggleAll,
}: PendingDocumentsProps) {
  if (documents.length === 0) {
    return (
      <Text type="body" color="secondary">
        {COPY.empty}
      </Text>
    )
  }
  const choosable = documents.filter(
    (document) => !isBlocked(document, findings),
  )
  const chosenCount = choosable.filter((document) =>
    selectedIds.has(toDocumentId(document)),
  ).length
  return (
    <VStack gap={4}>
      <HStack gap={3} align="center" wrap="wrap">
        <Heading level={2}>{COPY.title(String(documents.length))}</Heading>
        <CheckboxInput
          label={COPY.selectAll}
          value={
            chosenCount === 0
              ? false
              : chosenCount === choosable.length
                ? true
                : 'indeterminate'
          }
          isDisabled={choosable.length === 0}
          onChange={onToggleAll}
        />
      </HStack>
      {documents.map((document) => (
        <PendingDocumentRow
          key={toDocumentId(document)}
          document={document}
          findings={findings.filter(
            (finding) => toDocumentId(finding) === toDocumentId(document),
          )}
          isSelected={selectedIds.has(toDocumentId(document))}
          onToggle={onToggle}
        />
      ))}
    </VStack>
  )
}

function PendingDocumentRow({
  document,
  findings,
  isSelected,
  onToggle,
}: {
  document: PendingDocument
  findings: PendingFinding[]
  isSelected: boolean
  onToggle: PendingDocumentsProps['onToggle']
}) {
  const blocked = isBlocked(document, findings)
  const title = `${CMS_PUBLISHING_MESSAGES.collections[document.collection]} · ${document.title}`
  return (
    <VStack gap={2}>
      <HStack gap={2} align="center" wrap="wrap">
        <CheckboxInput
          label={title}
          value={isSelected && !blocked}
          isDisabled={blocked}
          onChange={(checked) => {
            onToggle(document, checked)
          }}
        />
        <Token
          label={document.isNew ? COPY.isNew : COPY.isChanged}
          color={document.isNew ? 'green' : 'blue'}
          size="sm"
        />
        <Text type="supporting" color="secondary">
          {COPY.fieldCount(String(document.changes.length))}
        </Text>
        {blocked && <Token label={COPY.blocked} color="red" size="sm" />}
      </HStack>
      {findings.length > 0 && (
        <DraftChecks
          findings={findings}
          passedLabel={CHECKS_COPY.passed}
          toFieldLabel={(field) => field}
        />
      )}
      <Collapsible
        defaultIsOpen={false}
        trigger={
          <Text type="supporting">
            {CMS_PUBLISHING_MESSAGES.diff.label(document.title)}
          </Text>
        }
      >
        <FieldChanges changes={document.changes} />
      </Collapsible>
    </VStack>
  )
}
