import { AiAssist } from '../../features/ai-assist/ai-assist'
import type { NoteAssistantRequest } from '../../features/note-editor/note-editor'
import type { Locale } from '../../shared/i18n/locale'

/** The AI assistant of one text of a note, in the locale being edited. */
export function NoteFieldAssistant({
  noteKey,
  locale,
  field,
  modes,
  currentText,
  onApply,
}: NoteAssistantRequest & { noteKey: string; locale: Locale }) {
  return (
    <AiAssist
      target={{
        kind: 'field',
        collection: 'note',
        key: noteKey,
        field,
        locale,
      }}
      modes={modes}
      currentText={currentText}
      onApply={onApply}
    />
  )
}

/** The assistant of the texts of one note, as the form asks for it. */
export function toNoteAssistant(noteKey: string, locale: Locale) {
  return (request: NoteAssistantRequest) => (
    <NoteFieldAssistant noteKey={noteKey} locale={locale} {...request} />
  )
}
