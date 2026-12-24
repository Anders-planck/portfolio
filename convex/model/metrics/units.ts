import type { MutationCtx } from '../../_generated/server'
import { toSeedUnit } from './seed'
import { MAX_METRICS } from './tables'

/**
 * Gives the definitions saved before the unit existed the seed's unit for
 * their key (decisioni 2e6). Nothing is guessed from the label: a key the
 * seed does not have keeps no unit and is returned for the owner to fill.
 * Running it again changes nothing.
 */
export async function fillUnitsFromSeed(ctx: MutationCtx) {
  let filled = 0
  const unknownKeys: string[] = []
  for (const metric of await ctx.db.query('metrics').take(MAX_METRICS)) {
    if (metric.unit !== undefined) {
      continue
    }
    const unit = toSeedUnit(metric.key)
    if (unit === null) {
      unknownKeys.push(metric.key)
      continue
    }
    await ctx.db.patch(metric._id, { unit })
    filled += 1
  }
  return { filled, unknownKeys }
}
