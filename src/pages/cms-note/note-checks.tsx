import { Center } from '@astryxdesign/core/Center'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { EditableNote } from '../../entities/note/note-draft'
import {
  toFindingPlace,
  toFindingText,
} from '../../entities/release/to-finding-text'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import type { Locale } from '../../shared/i18n/locale'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'

const CHECKS_COPY = CMS_MESSAGES.checks

type Finding = EditableNote['findings'][number]

/** Fields the editor names its own way: the row says what the owner sees. */
const EDITOR_FIELDS: Readonly<Record<string, string>> = {
  summary: CMS_MESSAGES.notes.editor.fields.summary,
}

function toWhere(finding: Finding) {
  const field = EDITOR_FIELDS[finding.field]
  const place =
    field === undefined || finding.locale === null
      ? toFindingPlace(finding)
      : CHECKS_COPY.findingWhere(
          field,
          CMS_PUBLISHING_MESSAGES.localeNames[finding.locale],
        )
  return `${CHECKS_COPY.rowSeverities[finding.severity]} · ${place}`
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

/** A missing summary in `locale`: its row leads to the field, marked. */
export function isMissingSummaryIn(
  finding: Pick<Finding, 'rule' | 'locale'>,
  locale: Locale,
) {
  return finding.rule === 'note-summary' && finding.locale === locale
}

/**
 * What publish would refuse or warn about, every message read in full. A
 * missing summary in this locale is a `CmsRow` that leads to its field, as a
 * row of Progetto does; the other rows lead nowhere.
 */
export function NoteChecks({
  findings,
  locale,
  onReachSummary,
}: {
  findings: readonly Finding[]
  locale: Locale
  onReachSummary: () => void
}) {
  const isBlocked = findings.some(({ severity }) => severity === 'block')
  return (
    <CmsList label={CMS_MESSAGES.notes.editor.checksSection}>
      {findings.length === 0 && (
        <PassedRow label={CMS_MESSAGES.notes.editor.checksPassed} />
      )}
      {findings.length > 0 && !isBlocked && (
        <PassedRow label={CMS_NOTE_MESSAGES.editor.noBlocks} />
      )}
      {findings.map((finding, position) =>
        isMissingSummaryIn(finding, locale) ? (
          <CmsRow
            key={position}
            lead={<CmsToneIcon tone={finding.severity} />}
            // Both wrap: `CmsRow` would cut them to one line.
            title={
              <Text
                display="block"
                weight="semibold"
                className="whitespace-normal"
              >
                {toFindingText(finding.rule)}
              </Text>
            }
            description={
              <Text
                display="block"
                type="supporting"
                color="secondary"
                className="whitespace-normal"
              >
                {toWhere(finding)}
              </Text>
            }
            onClick={onReachSummary}
            // The arrow on phones too, where a row has none: it leads on.
            hasChevron={false}
            end={
              <HStack className="text-(--cms-faint-color)">
                <CmsIcon name="chevron" />
              </HStack>
            }
          />
        ) : (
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
                {toFindingText(finding.rule)}
              </Text>
              <Text type="supporting" color="secondary">
                {toWhere(finding)}
              </Text>
            </VStack>
          </HStack>
        ),
      )}
    </CmsList>
  )
}
