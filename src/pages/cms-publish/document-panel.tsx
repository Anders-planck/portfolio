import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'

import { FieldChanges } from '../../entities/release/field-changes'
import { formatCmsDay } from '../../entities/release/format-cms-date-time'
import { toKindName } from '../../entities/release/to-document-label'
import { toEditorPath } from '../../entities/release/to-editor-path'
import { toFindingSentence } from '../../entities/release/to-finding-text'
import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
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
  return (
    <CmsPanel
      isOpen
      itemKey={toDocumentId(document)}
      title={document.title}
      description={
        document.deletedAt === undefined
          ? toDocumentSummary(
              document,
              blocked,
              toWarningCount(document, findings),
            )
          : COPY.changes.deletedOn(
              toKindName(document.collection),
              document.collection !== 'project',
              formatCmsDay(document.deletedAt),
            )
      }
      badge={<Token color={color} label={label} size="sm" />}
      footer={
        // A deleted document has no editor: it waits in the Cestino.
        <Button
          size="lg"
          variant="primary"
          {...(document.change === 'removal'
            ? { label: COPY.changes.openTrash, href: '/cms/cestino' }
            : { label: COPY.changes.openEditor, href: toEditorPath(document) })}
          className="flex-1"
        />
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
          {document.slug === undefined ? (
            <FieldChanges changes={document.changes} />
          ) : (
            <Text type="supporting" size="xsm" color="secondary">
              {COPY.changes.noteLeaves(document.slug)}
            </Text>
          )}
        </VStack>
        {notices('warn')}
      </VStack>
    </CmsPanel>
  )
}
