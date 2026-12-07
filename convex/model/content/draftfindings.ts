import type { QueryCtx } from '../../_generated/server'
import { readDraftSnapshot } from './drafts'
import { readRuleContext } from './rulecontext'
import { type DocumentFinding, PUBLISH_RULES, runPublishRules } from './rules'
import type { DocumentRef } from './snapshot'

/**
 * The publish rules on a saved draft, as publish would run them: what an
 * editor shows live. Reserved terms are matched here on the server, and a
 * finding says only the field and locale. No draft yet: nothing to check.
 */
export async function readDraftFindings(
  ctx: QueryCtx,
  ref: DocumentRef,
): Promise<DocumentFinding[]> {
  const snapshot = await readDraftSnapshot(ctx, ref)
  if (snapshot === null) {
    return []
  }
  return runPublishRules(
    [snapshot],
    PUBLISH_RULES,
    await readRuleContext(ctx, [snapshot]),
  )
}
