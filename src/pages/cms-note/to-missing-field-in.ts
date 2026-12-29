import type { EditableNote } from '../../entities/note/note-draft'
import type { NoteCheckedField } from '../../features/note-editor/note-text-fields'
import type { Locale } from '../../shared/i18n/locale'

type Finding = EditableNote['findings'][number]

/**
 * The field a missing title or summary in `locale` leads to, marked; null
 * for any other finding, which leads nowhere.
 */
export function toMissingFieldIn(
  finding: Pick<Finding, 'rule' | 'locale'>,
  locale: Locale,
): NoteCheckedField | null {
  if (finding.locale !== locale) {
    return null
  }
  if (finding.rule === 'note-title') {
    return 'title'
  }
  return finding.rule === 'note-summary' ? 'summary' : null
}
