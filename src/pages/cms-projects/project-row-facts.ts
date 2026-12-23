import { toPlainTextFromRenderedText } from '../../entities/metric/to-plain-text-from-rendered-text'
import {
  toMilestonePeriodText,
  toShortMonthName,
} from '../../entities/milestone/to-milestone-period-text'
import type { ProjectRow } from '../../entities/project/project-draft'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import type { CmsTone } from '../../shared/ui/cms/cms-status'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/** The one state a row and its panel name, with the colour of its dot. */
export function toRowStatus({
  publication,
  visibility,
  isHidden,
}: Pick<ProjectRow, 'publication' | 'visibility' | 'isHidden'>): {
  tone: CmsTone
  label: string
} {
  // What is not live yet comes first: it is what the owner has to act on.
  if (publication !== 'published') {
    const label = LIST_COPY.statuses[publication]
    return {
      tone: publication === 'changed' ? 'info' : 'muted',
      label:
        visibility === 'reserved'
          ? `${label}${LIST_COPY.localeSeparator}${LIST_COPY.reserved}`
          : label,
    }
  }
  if (isHidden) {
    return { tone: 'muted', label: LIST_COPY.hidden }
  }
  return visibility === 'reserved'
    ? { tone: 'warn', label: LIST_COPY.reserved }
    : { tone: 'ok', label: LIST_COPY.statuses.published }
}

export function toRowTitle({ title }: Pick<ProjectRow, 'title'>): string {
  return title === '' ? LIST_COPY.untitled : title
}

/** The slab's proof as plain words, or that it has no number yet. */
export function toRowProof({ proof }: Pick<ProjectRow, 'proof'>): string {
  const text = toPlainTextFromRenderedText(proof, LIST_COPY.unavailable)
  return text === '' ? LIST_COPY.noNumber : text
}

/**
 * The years a project spans, as short as they can be said: `2026`,
 * `mar 2026 — oggi`, `2025–2026`, `ago–ott 2025`.
 */
export function toRowPeriod({
  startedOn,
  endedOn,
}: Pick<ProjectRow, 'startedOn' | 'endedOn'>): string {
  if (endedOn === null) {
    return startedOn.month === null
      ? String(startedOn.year)
      : toMilestonePeriodText({ startedOn, endedOn }, 'it', LIST_COPY.ongoing)
  }
  const isSameYear = startedOn.year === endedOn.year
  if (startedOn.month === null && endedOn.month === null) {
    return isSameYear
      ? String(startedOn.year)
      : `${String(startedOn.year)}–${String(endedOn.year)}`
  }
  if (isSameYear && startedOn.month !== null && endedOn.month !== null) {
    return `${toShortMonthName(startedOn.month, 'it')}–${toShortMonthName(endedOn.month, 'it')} ${String(endedOn.year)}`
  }
  return toMilestonePeriodText({ startedOn, endedOn }, 'it', LIST_COPY.ongoing)
}

/** What publish would complain about, or nothing to say. */
export function toRowChecks({
  blockCount,
  warnCount,
}: Pick<ProjectRow, 'blockCount' | 'warnCount'>): string | null {
  const parts = [
    blockCount > 0 ? LIST_COPY.blocks(String(blockCount)) : null,
    warnCount > 0 ? LIST_COPY.warns(String(warnCount)) : null,
  ].filter((part) => part !== null)
  return parts.length === 0 ? null : parts.join(LIST_COPY.localeSeparator)
}
