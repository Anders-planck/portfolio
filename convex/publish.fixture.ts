import type { FunctionReturnType } from 'convex/server'

import type { api } from './_generated/api'

type PublishOutcome = FunctionReturnType<typeof api.content.publish>

/**
 * A publish outcome with its warnings left out, for tests about what blocks:
 * warnings such as missing translations come with most test documents.
 */
export function keepBlockingFindings(outcome: PublishOutcome): PublishOutcome {
  return 'findings' in outcome
    ? {
        ...outcome,
        findings: outcome.findings.filter(
          (finding) => finding.severity === 'block',
        ),
      }
    : outcome
}
