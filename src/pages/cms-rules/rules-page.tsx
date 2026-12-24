import { Grid } from '@astryxdesign/core/Grid'
import { VStack } from '@astryxdesign/core/Stack'
import { useState } from 'react'

import { SaveStatus } from '../../entities/draft/save-status'
import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { useIsNarrowCms } from '../../shared/ui/cms/use-cms-viewport'
import { AiLimits } from './ai-limits'
import {
  ReservedTermsPanel,
  type ReservedTermsPanelProps,
} from './reserved-terms-panel'
import { RuleChecksList } from './rule-checks-list'
import { RULES_MESSAGES } from './rules-messages'
import type { RuleSettingChoice, RulesOverview } from './rules-overview'

export interface RulesPageProps {
  overview: RulesOverview
  onChooseRuleSetting: (choice: RuleSettingChoice) => Promise<void>
  onAddTerm: ReservedTermsPanelProps['onAddTerm']
  onRemoveTerm: ReservedTermsPanelProps['onRemoveTerm']
}

/**
 * CMS Regole (boards `Regole`, `TRegole`): the publish checks with what each
 * does when it fails, the reserved terms (masked) and what the AI may do. It
 * renders what it is given; `cms-rules-page.tsx` wires the Convex functions.
 */
export function RulesPage({
  overview,
  onChooseRuleSetting,
  onAddTerm,
  onRemoveTerm,
}: RulesPageProps) {
  const [hasSaveFailed, setHasSaveFailed] = useState(false)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const takeRefusal = useBackendRefusal()
  const isNarrow = useIsNarrowCms()

  const chooseRuleSetting = async (choice: RuleSettingChoice) => {
    setHasSaveFailed(false)
    try {
      await onChooseRuleSetting(choice)
      setSavedAt(Date.now())
    } catch (error: unknown) {
      if (!takeRefusal(error)) {
        setHasSaveFailed(true)
        setSavedAt(null)
      }
    }
  }

  const checks = (
    <VStack className="min-w-0">
      <RuleChecksList
        checks={overview.checks}
        onChooseRuleSetting={chooseRuleSetting}
      />
    </VStack>
  )
  const aside = (
    <VStack className="min-w-0 gap-4">
      <ReservedTermsPanel
        reservedTermCount={overview.reservedTermCount}
        onAddTerm={onAddTerm}
        onRemoveTerm={onRemoveTerm}
      />
      <AiLimits />
    </VStack>
  )

  return (
    <>
      <CmsPageHeader
        title={RULES_MESSAGES.title}
        description={RULES_MESSAGES.intro}
        actions={
          savedAt === null ? null : (
            <SaveStatus
              saveState={{ kind: 'saved', savedAt }}
              onRetry={() => undefined}
              look="caption"
            />
          )
        }
      />
      {hasSaveFailed && (
        <CmsNotice tone="err" lead={RULES_MESSAGES.checks.saveFailed} />
      )}
      {isNarrow ? (
        <VStack className="gap-4">
          {checks}
          {aside}
        </VStack>
      ) : (
        /* The board's columns: no theme token has this ratio. */
        <Grid className="grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] items-start gap-4">
          {checks}
          {aside}
        </Grid>
      )}
    </>
  )
}
