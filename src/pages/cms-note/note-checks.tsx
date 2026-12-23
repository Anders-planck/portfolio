import { Center } from '@astryxdesign/core/Center'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { EditableNote } from '../../entities/note/note-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList } from '../../shared/ui/cms/cms-list'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'

const CHECKS_COPY = CMS_MESSAGES.checks
const FINDING_COPY: Readonly<Record<string, string>> = CHECKS_COPY.findings
const FIELD_COPY: Readonly<Record<string, string>> =
  CMS_MESSAGES.notes.findingFields

type Finding = EditableNote['findings'][number]

function toWhere({ severity, field, locale }: Finding) {
  return `${CHECKS_COPY.severities[severity]} · ${CHECKS_COPY.findingWhere(
    FIELD_COPY[field] ?? field,
    locale === null
      ? CHECKS_COPY.sharedField
      : CMS_MESSAGES.locale.names[locale],
  )}`
}

function PassedRow({ label }: { label: string }) {
  return (
    <HStack
      as="li"
      align="center"
      className="bg-surface min-h-14.5 gap-3.5 px-3.5 py-2"
    >
      <Center className="bg-success-muted text-on-success-muted size-8 shrink-0 rounded-full">
        <CmsIcon name="success" size="md" />
      </Center>
      <Text type="body" weight="semibold">
        {label}
      </Text>
    </HStack>
  )
}

/**
 * What publish would refuse or warn about. The rows are not `CmsRow`, which
 * cuts its lines: here every message is read in full.
 */
export function NoteChecks({ findings }: { findings: readonly Finding[] }) {
  const isBlocked = findings.some(({ severity }) => severity === 'block')
  return (
    <CmsList label={CMS_MESSAGES.notes.editor.checksSection}>
      {findings.length === 0 && (
        <PassedRow label={CMS_MESSAGES.notes.editor.checksPassed} />
      )}
      {findings.length > 0 && !isBlocked && (
        <PassedRow label={CMS_NOTE_MESSAGES.editor.noBlocks} />
      )}
      {findings.map((finding, position) => (
        <HStack
          as="li"
          // Findings are recomputed on every save; their order is stable.
          key={position}
          align="center"
          className="bg-surface min-h-14.5 gap-3.5 px-3.5 py-2"
        >
          <CmsToneIcon tone={finding.severity} />
          <VStack className="min-w-0">
            <Text type="body" weight="semibold">
              {FINDING_COPY[finding.rule] ??
                CHECKS_COPY.otherFinding(finding.rule)}
            </Text>
            <Text type="supporting" color="secondary">
              {toWhere(finding)}
            </Text>
          </VStack>
        </HStack>
      ))}
    </CmsList>
  )
}
