import { Banner } from '@astryxdesign/core/Banner'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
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
    return <Banner status="error" title={RULES_MESSAGES.loadFailed} />
  }
  if (overview.isPending) {
    return (
      <Text type="body" role="status">
        {RULES_MESSAGES.loading}
      </Text>
    )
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
