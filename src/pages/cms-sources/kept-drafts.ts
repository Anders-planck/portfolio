import type { ISODateString } from '@astryxdesign/core/Calendar'

import { isCountTyped } from './count-draft'
import type { CountDraft } from './count-fields'
import {
  isFormFilled,
  type NewSourceForm,
} from './to-metric-definition-from-form'

/** The counts and the new source typed on Fonti, panels open or closed. */
export interface KeptDrafts {
  counts: Partial<Record<string, CountDraft>>
  form: NewSourceForm | undefined
}

export const NO_KEPT_DRAFTS: KeptDrafts = { counts: {}, form: undefined }

/** Any count or the new source holds something typed, as of `today`. */
export function isAnyTyped({ counts, form }: KeptDrafts, today: ISODateString) {
  return (
    Object.values(counts).some(
      (count) => count !== undefined && isCountTyped(count, today),
    ) ||
    (form !== undefined && isFormFilled(form))
  )
}
