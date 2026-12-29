import type { MutationCtx } from '../../_generated/server'
import { publishSeedHomeOnce } from '../home/seed'
import { seedMetricsOnce } from '../metrics/seed'
import { publishSeedProjectsOnce } from '../projects/seed'
import { SEED_HOME_DOCUMENTS, SEED_PAGE_DOCUMENTS } from '../seed/documents'
import { markSeedTranslationsReviewed } from '../seed/markreviewed'
import { seedGlossaryOnce } from '../translations/seed'
import { publishSeedProfileOnce } from './seed'

/**
 * Publishes the seed content: the metrics, the Profile, the nine projects,
 * then Home (its page, scene and milestones) and the translation glossary,
 * and marks its translations reviewed (the owner approved them). Each part
 * does nothing once it has been published, so retries are safe.
 */
export async function publishSeedContentOnce(ctx: MutationCtx, now: number) {
  // Percorso's stats and bullets reference these metrics.
  await seedMetricsOnce(ctx, now)
  await publishSeedProfileOnce(ctx, now)
  await publishSeedProjectsOnce(ctx, now)
  await publishSeedHomeOnce(ctx, now)
  await seedGlossaryOnce(ctx, now)
  await markSeedTranslationsReviewed(
    ctx,
    [...SEED_HOME_DOCUMENTS, ...SEED_PAGE_DOCUMENTS],
    now,
  )
}
