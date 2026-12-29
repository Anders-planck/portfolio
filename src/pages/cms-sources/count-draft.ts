import type { ISODateString } from '@astryxdesign/core/Calendar'

import type { CountDraft } from './count-fields'

/** Anything typed: the count differs from the empty one of `today`. */
export function isCountTyped(count: CountDraft, today: ISODateString) {
  return (
    count.value !== null || count.evidence !== '' || count.countedOn !== today
  )
}
