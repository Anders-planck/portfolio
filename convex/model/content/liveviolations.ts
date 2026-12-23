import type { QueryCtx } from '../../_generated/server'
import { toDocumentTitle } from '../publishing/title'
import { readLiveSnapshots } from './pointers'
import { readRuleContext } from './rulecontext'
import { type DocumentFinding, PUBLISH_RULES, runPublishRules } from './rules'
import { type Snapshot, toDocumentPath } from './snapshot'

/**
 * Live content that fails a rule now (ADR 0003, resolution 15): a term
 * added after a publish, alt removed from a live image, a check made
 * stricter in Regole. The same rules publish runs, over the live versions;
 * only blocking findings, since a warning never stopped anything.
 */
export async function readLiveViolations(
  ctx: QueryCtx,
): Promise<DocumentFinding[]> {
  return toViolations(ctx, await readLiveSnapshots(ctx))
}

/** The same, each with what the CMS calls its document. */
export async function readTitledLiveViolations(ctx: QueryCtx) {
  const snapshots = await readLiveSnapshots(ctx)
  const titles = new Map(
    snapshots.map((snapshot) => [
      toDocumentPath(snapshot),
      toDocumentTitle(snapshot),
    ]),
  )
  const violations = await toViolations(ctx, snapshots)
  return violations.map((violation) => ({
    ...violation,
    title: titles.get(toDocumentPath(violation)) ?? violation.key,
  }))
}

async function toViolations(
  ctx: QueryCtx,
  snapshots: Snapshot[],
): Promise<DocumentFinding[]> {
  const findings = runPublishRules(
    snapshots,
    PUBLISH_RULES,
    await readRuleContext(ctx, snapshots),
  )
  return findings.filter((finding) => finding.severity === 'block')
}
