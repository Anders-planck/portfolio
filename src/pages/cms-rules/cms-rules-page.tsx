import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
import { RULES_MESSAGES } from './rules-messages'
import { RulesPage } from './rules-page'

const RULES_OVERVIEW_QUERY_OPTIONS = convexQueryOptions(
  api.rules.getRulesOverview,
  {},
)

/**
 * `/cms/regole`: the Regole screen on the owner's Convex functions (ADR
 * 0005, 0009). `RulesPage` renders what it is given; this reads the
 * overview and hands it the commands.
 */
export function CmsRulesPage() {
  const overview = useQuery(RULES_OVERVIEW_QUERY_OPTIONS)
  const chooseRuleSetting = useMutation(api.rules.chooseRuleSetting)
  const addTerm = useMutation(api.rules.addTerm)
  const removeTerm = useMutation(api.rules.removeTerm)

  if (overview.isError) {
    return <CmsNotice tone="err" lead={RULES_MESSAGES.loadFailed} />
  }
  if (overview.isPending) {
    return <CmsLoading />
  }
  return (
    <RulesPage
      overview={overview.data}
      onChooseRuleSetting={async (choice) => {
        await chooseRuleSetting(choice)
      }}
      onAddTerm={(term) => addTerm({ term })}
      onRemoveTerm={(term) => removeTerm({ term })}
    />
  )
}
