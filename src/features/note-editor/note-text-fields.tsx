import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { type ReactNode, type RefObject, useId, useRef } from 'react'
import { flushSync } from 'react-dom'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import {
  insertMarkdown,
  MARKDOWN_TOOLS,
  type MarkdownTool,
} from './insert-markdown'
import type { NoteForm } from './use-note-form'

const FIELD_COPY = CMS_MESSAGES.notes.editor.fields
const COPY = CMS_NOTE_MESSAGES.editor

/** The tools the boards draw as grey buttons: they insert a whole block. */
const INSERTS = { case: true, metric: true, figure: true }

/** The Markdown buttons over the text; each writes its syntax at the caret. */
function MarkdownToolbar({
  onInsert,
}: {
  onInsert: (tool: MarkdownTool) => void
}) {
  return (
    <HStack role="toolbar" aria-label={COPY.toolbar} gap={0.5} wrap="wrap">
      {MARKDOWN_TOOLS.map((tool) => (
        <Button
          key={tool}
          variant={tool in INSERTS ? 'secondary' : 'ghost'}
          size="sm"
          className="min-w-9"
          label={COPY.tools[tool].sign}
          aria-label={COPY.tools[tool].name}
          onClick={() => {
            onInsert(tool)
          }}
        />
      ))}
    </HStack>
  )
}

function useMarkdownInsert(
  textarea: RefObject<HTMLTextAreaElement | null>,
  { content, editContent }: NoteForm,
) {
  return (tool: MarkdownTool) => {
    const element = textarea.current
    if (element === null) {
      return
    }
    const next = insertMarkdown(
      content.body,
      { start: element.selectionStart, end: element.selectionEnd },
      tool,
    )
    // The caret is set on the new text, so it must be in the field first.
    flushSync(() => {
      editContent({ body: next.body })
    })
    element.focus()
    element.setSelectionRange(next.caret, next.caret)
  }
}

/**
 * The note's texts in one locale: the toolbar beside the view switch, then
 * title, summary and Markdown body. `preview` takes the fields' place.
 */
export function NoteTextFields({
  form,
  viewSwitch,
  preview,
}: {
  form: NoteForm
  viewSwitch: ReactNode
  preview: ReactNode
}) {
  const { content, editContent } = form
  const textarea = useRef<HTMLTextAreaElement>(null)
  const insert = useMarkdownInsert(textarea, form)
  const summaryHelp = useId()
  const bodyHelp = useId()
  return (
    <>
      <HStack gap={2} align="center" justify="between" wrap="wrap">
        {preview === null ? <MarkdownToolbar onInsert={insert} /> : <HStack />}
        {viewSwitch}
      </HStack>
      {preview ?? (
        <>
          <TextInput
            label={FIELD_COPY.title}
            value={content.title}
            onChange={(title) => {
              editContent({ title })
            }}
          />
          <VStack gap={1.5}>
            <TextArea
              label={FIELD_COPY.summary}
              aria-describedby={summaryHelp}
              value={content.summary}
              rows={2}
              onChange={(summary) => {
                editContent({ summary })
              }}
            />
            <Text
              id={summaryHelp}
              type="supporting"
              color="secondary"
              className="leading-snug"
            >
              {FIELD_COPY.summaryHelp}
            </Text>
          </VStack>
          <VStack gap={1.5} className="flex-1">
            <TextArea
              ref={textarea}
              label={FIELD_COPY.body}
              aria-describedby={bodyHelp}
              value={content.body}
              // Its least height; it takes the rest of the screen.
              rows={15}
              // The field wraps its box twice; each layer passes the height down.
              containerClassName="flex-1 *:last:flex *:last:flex-1 *:last:flex-col"
              controlClassName="flex! flex-1 flex-col *:flex-1"
              onChange={(body) => {
                editContent({ body })
              }}
            />
            <Text
              id={bodyHelp}
              type="supporting"
              color="secondary"
              className="leading-snug"
            >
              {FIELD_COPY.bodyHelp}
            </Text>
          </VStack>
        </>
      )}
    </>
  )
}
