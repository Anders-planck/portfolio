import type { FunctionArgs, FunctionReturnType } from 'convex/server'

import type { api } from '../../../convex/_generated/api'

/** What Regole reads: every check in order and the reserved-term count. */
export type RulesOverview = FunctionReturnType<
  typeof api.rules.getRulesOverview
>
export type RuleCheck = RulesOverview['checks'][number]
export type ConfigurableCheck = Extract<RuleCheck, { kind: 'configurable' }>
export type RuleSettingChoice = FunctionArgs<typeof api.rules.chooseRuleSetting>

export type TermAddOutcome = FunctionReturnType<typeof api.rules.addTerm>
export type TermRemoveOutcome = FunctionReturnType<typeof api.rules.removeTerm>
