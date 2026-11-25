import { Banner } from '@astryxdesign/core/Banner'
import { Card } from '@astryxdesign/core/Card'
import { Grid } from '@astryxdesign/core/Grid'
import { Layout, LayoutContent, VStack } from '@astryxdesign/core/Layout'
import { List, ListItem } from '@astryxdesign/core/List'
import { Heading, Text } from '@astryxdesign/core/Text'
import { useState } from 'react'

import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import {
  ReservedTermsPanel,
  type ReservedTermsPanelProps,
} from './reserved-terms-panel'
import { RuleChecksTable } from './rule-checks-table'
import { RULES_MESSAGES } from './rules-messages'
import type { RuleSettingChoice, RulesOverview } from './rules-overview'

export interface RulesPageProps {
  overview: RulesOverview
  onChooseRuleSetting: (choice: RuleSettingChoice) => Promise<void>
  onAddTerm: ReservedTermsPanelProps['onAddTerm']
  onRemoveTerm: ReservedTermsPanelProps['onRemoveTerm']
}

// Grid takes its column width in px: the two AI cards side by side on a
// wide screen, one per line on a phone.
const CARD_MIN_WIDTH_PX = 280

/**
 * CMS Regole (mockup `cms-regole`): the publish checks with what each does
 * when it fails, the reserved terms (masked) and what the AI may do. It
 * renders what it is given; `cms-rules-page.tsx` wires the Convex functions.
 */
export function RulesPage({
  overview,
  onChooseRuleSetting,
  onAddTerm,
  onRemoveTerm,
}: RulesPageProps) {
  const [hasSaveFailed, setHasSaveFailed] = useState(false)
  const takeRefusal = useBackendRefusal()

  const chooseRuleSetting = async (choice: RuleSettingChoice) => {
    setHasSaveFailed(false)
    await onChooseRuleSetting(choice).catch((error: unknown) => {
      if (!takeRefusal(error)) {
        setHasSaveFailed(true)
      }
    })
  }

  return (
    <Layout
      content={
        <LayoutContent padding={6}>
          <VStack gap={6}>
            <VStack gap={1}>
              <Heading level={1}>{RULES_MESSAGES.title}</Heading>
              <Text color="secondary">{RULES_MESSAGES.intro}</Text>
            </VStack>
            <VStack gap={3}>
              <Heading level={2}>{RULES_MESSAGES.checks.title}</Heading>
              {hasSaveFailed && (
                <Banner
                  status="error"
                  title={RULES_MESSAGES.checks.saveFailed}
                />
              )}
              <RuleChecksTable
                checks={overview.checks}
                onChooseRuleSetting={chooseRuleSetting}
              />
            </VStack>
            <ReservedTermsPanel
              reservedTermCount={overview.reservedTermCount}
              onAddTerm={onAddTerm}
              onRemoveTerm={onRemoveTerm}
            />
            <Grid columns={{ minWidth: CARD_MIN_WIDTH_PX, max: 2 }} gap={4}>
              <AiLimitsCard
                title={RULES_MESSAGES.ai.canTitle}
                entries={RULES_MESSAGES.ai.can}
              />
              <AiLimitsCard
                title={RULES_MESSAGES.ai.cannotTitle}
                entries={RULES_MESSAGES.ai.cannot}
              />
            </Grid>
          </VStack>
        </LayoutContent>
      }
    />
  )
}

/** What the AI assistant may and may not do: plain text, not settings. */
function AiLimitsCard({
  title,
  entries,
}: {
  title: string
  entries: readonly string[]
}) {
  return (
    <Card>
      <VStack gap={2}>
        <Heading level={2}>{title}</Heading>
        <List density="compact">
          {entries.map((entry) => (
            <ListItem key={entry} label={entry} />
          ))}
        </List>
      </VStack>
    </Card>
  )
}
