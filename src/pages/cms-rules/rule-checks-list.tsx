import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'

import { CmsList } from '../../shared/ui/cms/cms-list'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'
import { RULES_MESSAGES } from './rules-messages'
import type {
  ConfigurableCheck,
  RuleCheck,
  RuleSettingChoice,
} from './rules-overview'

export interface RuleChecksListProps {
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
export function RuleChecksList({
  checks,
  onChooseRuleSetting,
}: RuleChecksListProps) {
  return (
    <CmsList label={CHECKS_COPY.listLabel}>
      {checks.map((check) => (
        <RuleCheckRow
          key={check.key}
          check={check}
          onChooseRuleSetting={onChooseRuleSetting}
        />
      ))}
    </CmsList>
  )
}

/**
 * One check. On phones what it does when it fails goes under its words, and
 * the switch stays beside them.
 */
function RuleCheckRow({
  check,
  onChooseRuleSetting,
}: {
  check: RuleCheck
  onChooseRuleSetting: RuleChecksListProps['onChooseRuleSetting']
}) {
  const isPhone = useIsPhoneCms()
  const label = CHECKS_COPY.labels[check.key]
  // Resolution 18: an always-on check is text, never a toggle.
  const severity =
    check.kind === 'always-on' ? (
      <Token label={CHECKS_COPY.alwaysOn} />
    ) : (
      <HStack className="w-26 shrink-0">
        <Selector
          label={CHECKS_COPY.severityLabel(label)}
          isLabelHidden
          options={SEVERITY_OPTIONS}
          width="100%"
          value={check.severity}
          changeAction={async (chosen) => {
            if (isSeverity(chosen)) {
              await onChooseRuleSetting({
                ...toChoice(check),
                severity: chosen,
              })
            }
          }}
        />
      </HStack>
    )
  return (
    <VStack
      as="li"
      className="min-h-15.5 justify-center gap-3.5 px-3.5 py-2.25"
    >
      <HStack align="center" className="gap-3.5">
        <CmsToneIcon
          tone={check.kind === 'always-on' ? 'block' : check.severity}
        />
        <VStack className="min-w-0 flex-1">
          <Text weight="semibold">{label}</Text>
          <Text type="supporting" color="secondary">
            {CHECKS_COPY.descriptions[check.key]}
          </Text>
        </VStack>
        {!isPhone && severity}
        {/* The board keeps the switch's room beside a check without one. */}
        {isPhone && check.kind === 'always-on' && (
          <HStack className="w-10 shrink-0" />
        )}
        {check.kind === 'configurable' && (
          <Switch
            label={CHECKS_COPY.enabledLabel(label)}
            isLabelHidden
            value={check.isEnabled}
            changeAction={async (isEnabled) => {
              await onChooseRuleSetting({ ...toChoice(check), isEnabled })
            }}
          />
        )}
      </HStack>
      {/* As the board: the choice under the words, the pill under the icon. */}
      {isPhone && (
        <HStack className={check.kind === 'configurable' ? 'ps-11.5' : ''}>
          {severity}
        </HStack>
      )}
    </VStack>
  )
}
