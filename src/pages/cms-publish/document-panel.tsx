import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'

import { FieldChanges } from '../../entities/release/field-changes'
import { toKindName } from '../../entities/release/to-document-label'
import { toEditorPath } from '../../entities/release/to-editor-path'
import { toFindingSentence } from '../../entities/release/to-finding-text'
import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { formatCmsDay } from '../../shared/i18n/format-cms-day'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import {
  isBlocked,
  type PendingDocument,
  type PendingFinding,
  toDocumentId,
  toDocumentStatus,
  toDocumentSummary,
  toWarningCount,
} from './pending-documents'

const COPY = CMS_PUBLISHING_MESSAGES.publish
const RULE_NAMES: Readonly<Record<string, string>> =
  CMS_AUDIT_MESSAGES.activity.rules

/** What publishing a deleted document takes off the site. */
function toRemovalSentence({
  collection,
  key,
  slug,
}: Pick<PendingDocument, 'collection' | 'key'> & { slug?: string }) {
  if (collection === 'note') {
    return slug === undefined ? null : COPY.changes.noteLeaves(slug)
  }
  return collection === 'project'
    ? COPY.changes.projectLeaves(key)
    : COPY.changes.milestoneLeaves
}

/** What one pending document changes, and what the rules say of it. */
export function DocumentPanel({
  document,
  findings,
  onClose,
}: {
  document: PendingDocument
  /** This document's own findings. */
  findings: readonly PendingFinding[]
  onClose: () => void
}) {
  const blocked = isBlocked(document, findings)
  const { color, label } = toDocumentStatus(document, blocked)
  // What blocks comes before the changes, what only warns after them.
  const notices = (severity: PendingFinding['severity']) =>
    findings
      .filter((finding) => finding.severity === severity)
      .map((finding, position) => (
        <CmsNotice
          // Findings are recomputed on every save; their order is stable.
          key={position}
          tone={severity === 'block' ? 'err' : 'warn'}
          isTopAligned
          lead={
            severity === 'block'
              ? COPY.checks.blocks
              : COPY.checks.warns(RULE_NAMES[finding.rule] ?? null)
          }
        >
          {toFindingSentence(finding)}
        </CmsNotice>
      ))
  // A deleted document still in the Cestino: its date, and the way back.
  const trashed =
    document.change === 'removal' && document.deletedAt !== undefined
      ? { ...document, deletedAt: document.deletedAt }
      : null
  return (
    <CmsPanel
      isOpen
      itemKey={toDocumentId(document)}
      title={document.title}
      description={
        trashed === null
          ? toDocumentSummary(
              document,
              blocked,
              toWarningCount(document, findings),
            )
          : COPY.changes.deletedOn(
              toKindName(trashed.collection),
              trashed.collection,
              formatCmsDay(trashed.deletedAt),
            )
      }
      badge={<Token color={color} label={label} size="sm" />}
      footer={
        // A deleted document has no editor: it waits in the Cestino, if
        // it was not deleted for good.
        document.change === 'removal' ? (
          trashed !== null && (
            <Button
              size="lg"
              variant="primary"
              label={COPY.changes.openTrash}
              href="/cms/cestino"
              className="flex-1"
            />
          )
        ) : (
          <Button
            size="lg"
            variant="primary"
            label={COPY.changes.openEditor}
            href={toEditorPath(document)}
            className="flex-1"
          />
        )
      }
      onClose={onClose}
    >
      {/* The panel's column would shrink the notices once it scrolls, and
          their words would spill over what follows. */}
      <VStack className="shrink-0 gap-4.5">
        {notices('block')}
        <VStack className="gap-4.5">
          {/* The boards head the changes only when nothing blocks them. */}
          {!blocked && (
            <Heading level={3}>{CMS_PUBLISHING_MESSAGES.diff.title}</Heading>
          )}
          {/* A removal has no fields to compare: one sentence says it. */}
          {document.change === 'removal' ? (
            <Text type="supporting" size="xsm" color="secondary">
              {toRemovalSentence(document)}
            </Text>
          ) : (
            <FieldChanges changes={document.changes} />
          )}
        </VStack>
        {notices('warn')}
      </VStack>
    </CmsPanel>
  )
}
