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
  // Where it stands, then what keeps it, or part of it, off the site. A live
  // one that is kept off says only that: its colour already says it is live.
  const isLive = publication === 'published'
  const words = [
    ...(isLive ? [] : [LIST_COPY.statuses[publication]]),
    ...(visibility === 'reserved' ? [LIST_COPY.reserved] : []),
    ...(isHidden ? [LIST_COPY.hidden] : []),
  ]
  return {
    tone: toTone(publication, visibility, isHidden),
    label:
      words.length === 0
        ? LIST_COPY.statuses.published
        : words.join(LIST_COPY.localeSeparator),
  }
}

function toTone(
  publication: ProjectRow['publication'],
  visibility: ProjectRow['visibility'],
  isHidden: boolean,
): CmsTone {
  if (publication !== 'published') {
    return publication === 'changed' ? 'info' : 'muted'
  }
  if (isHidden) {
    return 'muted'
  }
  return visibility === 'reserved' ? 'warn' : 'ok'
}
