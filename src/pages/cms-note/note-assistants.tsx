import { VStack } from '@astryxdesign/core/Stack'

import { AiAssist } from '../../features/ai-assist/ai-assist'
import type { AiMode } from '../../features/ai-assist/ai-assist-types'
import type { NoteTextField } from '../../features/note-editor/note-text-fields'
import type { NoteForm } from '../../features/note-editor/use-note-form'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import type { Locale } from '../../shared/i18n/locale'

const COPY = CMS_NOTE_MESSAGES.editor.assistant
const FIELD_NAMES = CMS_MESSAGES.notes.editor.fields

const MODES: Readonly<Record<NoteTextField, readonly AiMode[]>> = {
  body: ['rewrite', 'clarity', 'repetitions', 'verify-claims'],
  summary: ['rewrite', 'shorten', 'clarity'],
  title: ['title'],
}

/**
 * The note's one AI assistant, on the text the owner is writing in. Keyed by
 * field: a request and its decision stay with the text they were asked for.
 */
export function NoteAssistants({
  noteKey,
  locale,
  field,
  form: { content, editContent },
}: {
  noteKey: string
  locale: Locale
  field: NoteTextField
  form: NoteForm
}) {
  return (
    <VStack role="group" aria-label={COPY[field]}>
      <AiAssist
        key={field}
        target={{
          kind: 'field',
          collection: 'note',
          key: noteKey,
          field,
          locale,
        }}
        modes={MODES[field]}
        currentText={content[field]}
        onApply={(text) => {
          editContent({ [field]: text })
        }}
        subject={COPY.field(FIELD_NAMES[field])}
        hint={COPY.hint}
        {...(field === 'summary' ? { modeLabels: COPY.summaryModes } : {})}
      />
    </VStack>
  )
}
