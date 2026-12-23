import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import type { CmsTone } from '../../shared/ui/cms/cms-status'
import type { ProjectRow } from './project-draft'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/** What a project is on the site now, as its list row and its editor say it. */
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
