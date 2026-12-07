import { Selector } from '@astryxdesign/core/Selector'
import { Switch } from '@astryxdesign/core/Switch'
import { Table, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'

import { RULES_MESSAGES } from './rules-messages'
import type {
  ConfigurableCheck,
  RuleCheck,
  RuleSettingChoice,
} from './rules-overview'

export interface RuleChecksTableProps {
  checks: RuleCheck[]
  onChooseRuleSetting: (choice: RuleSettingChoice) => Promise<void>
}

const { checks: CHECKS_COPY } = RULES_MESSAGES

const SEVERITY_OPTIONS = (['block', 'warn'] as const).map((severity) => ({
  value: severity,
  label: CHECKS_COPY.severities[severity],
}))

function isSeverity(
  value: string | null,
): value is ConfigurableCheck['severity'] {
  return SEVERITY_OPTIONS.some((option) => option.value === value)
}

function toColumns(
  onChooseRuleSetting: RuleChecksTableProps['onChooseRuleSetting'],
): TableColumn<RuleCheck>[] {
  return [
    {
      key: 'check',
      header: CHECKS_COPY.columns.check,
      renderCell: (check) => CHECKS_COPY.labels[check.key],
    },
    {
      key: 'severity',
      header: CHECKS_COPY.columns.severity,
      renderCell: (check) =>
        check.kind === 'always-on' ? (
          <Text color="secondary">{CHECKS_COPY.alwaysOn}</Text>
        ) : (
          <Selector
            label={CHECKS_COPY.severityLabel(CHECKS_COPY.labels[check.key])}
            isLabelHidden
            options={SEVERITY_OPTIONS}
            value={check.severity}
            changeAction={async (severity) => {
              if (isSeverity(severity)) {
                await onChooseRuleSetting({ ...toChoice(check), severity })
              }
            }}
          />
        ),
    },
    {
      key: 'enabled',
      header: CHECKS_COPY.columns.enabled,
      // Resolution 18: an always-on check is text, never a toggle.
      renderCell: (check) =>
        check.kind === 'always-on' ? null : (
          <Switch
            label={CHECKS_COPY.enabledLabel(CHECKS_COPY.labels[check.key])}
            isLabelHidden
            value={check.isEnabled}
            changeAction={async (isEnabled) => {
              await onChooseRuleSetting({ ...toChoice(check), isEnabled })
            }}
          />
        ),
    },
  ]
}

function toChoice({
  key,
  isEnabled,
  severity,
}: ConfigurableCheck): RuleSettingChoice {
  return { key, isEnabled, severity }
}

/**
 * Regole, the checks: what each one does when it fails and whether it is
 * on. A choice saves as soon as it is made (resolution 14: no save button).
 */
export function RuleChecksTable({
  checks,
  onChooseRuleSetting,
}: RuleChecksTableProps) {
  return (
    <Table
      aria-label={CHECKS_COPY.tableLabel}
      data={checks}
      columns={toColumns(onChooseRuleSetting)}
      idKey="key"
    />
  )
}
