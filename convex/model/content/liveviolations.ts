import type { QueryCtx } from '../../_generated/server'
import { readLiveSnapshots } from './pointers'
import { readRuleContext } from './rulecontext'
import { type DocumentFinding, PUBLISH_RULES, runPublishRules } from './rules'

/**
 * Live content that fails a rule now (ADR 0003, resolution 15): a term
 * added after a publish, alt removed from a live image, a check made
 * stricter in Regole. The same rules publish runs, over the live versions;
 * only blocking findings, since a warning never stopped anything.
 */
export async function readLiveViolations(
  ctx: QueryCtx,
): Promise<DocumentFinding[]> {
  const snapshots = await readLiveSnapshots(ctx)
  const findings = runPublishRules(
    snapshots,
    PUBLISH_RULES,
    await readRuleContext(ctx, snapshots),
  )
  return findings.filter((finding) => finding.severity === 'block')
}
