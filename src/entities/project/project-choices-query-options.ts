import type { FunctionReturnType } from 'convex/server'

import { api } from '../../../convex/_generated/api'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'

/** A project as a picker offers it: key, Italian title, colour. */
export type ProjectChoice = FunctionReturnType<
  typeof api.projects.listChoices
>[number]

/** Every project, in project order, for the CMS pickers (owner only). */
export function projectChoicesQueryOptions() {
  return convexQueryOptions(api.projects.listChoices, {})
}
