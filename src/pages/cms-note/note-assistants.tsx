import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { AiAssist } from '../../features/ai-assist/ai-assist'
import type { AiMode } from '../../features/ai-assist/ai-assist-types'
import type { NoteForm } from '../../features/note-editor/use-note-form'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import type { Locale } from '../../shared/i18n/locale'

const COPY = CMS_NOTE_MESSAGES.editor.assistant

const ASSISTED_FIELDS = ['body', 'summary', 'title'] as const

const MODES: Readonly<
  Record<(typeof ASSISTED_FIELDS)[number], readonly AiMode[]>
> = {
  body: ['rewrite', 'clarity', 'repetitions', 'verify-claims'],
  summary: ['rewrite', 'shorten', 'clarity'],
  title: ['title'],
}

/** The AI assistant of the note's three texts, in the locale being edited. */
export function NoteAssistants({
  noteKey,
  locale,
  form: { content, editContent },
}: {
  noteKey: string
  locale: Locale
  form: NoteForm
}) {
  return ASSISTED_FIELDS.map((field) => (
    <VStack key={field} gap={1.5} role="group" aria-label={COPY[field]}>
      {field === 'body' ? null : (
        <Text type="body" size="sm" weight="semibold">
          {COPY[field]}
        </Text>
      )}
      <AiAssist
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
        {...(field === 'body' ? { hint: COPY.bodyHint } : {})}
        {...(field === 'summary' ? { modeLabels: COPY.summaryModes } : {})}
      />
    </VStack>
  ))
}
