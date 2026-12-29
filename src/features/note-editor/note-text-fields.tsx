import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { type ReactNode, type RefObject, useId, useRef } from 'react'
import { flushSync } from 'react-dom'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { FieldError } from '../../shared/ui/field-error'
import {
  insertMarkdown,
  MARKDOWN_TOOLS,
  type MarkdownTool,
} from './insert-markdown'
import { NoteConflictNotice } from './note-conflict-notice'
import type { NoteConflict } from './use-note-autosave'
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
    <HStack
      role="toolbar"
      aria-label={COPY.toolbar}
      gap={0.5}
      align="center"
      wrap="wrap"
    >
      {MARKDOWN_TOOLS.map((tool) => (
        // As the board draws them: the signs square, the inserts small.
        <Button
          key={tool}
          variant={tool in INSERTS ? 'secondary' : 'ghost'}
          size={tool in INSERTS ? 'sm' : 'md'}
          className={
            tool in INSERTS ? 'min-w-9' : 'w-9 min-w-9 px-0 pointer-coarse:w-11'
          }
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

export type NoteTextField = NoteConflict['field']

/** The texts the checks can find missing: a row of Controlli leads to each. */
export type NoteCheckedField = Extract<NoteTextField, 'title' | 'summary'>

const MISSING_COPY = {
  title: FIELD_COPY.titleMissing,
  summary: FIELD_COPY.summaryMissing,
}

/** A field a publish the checks stopped left missing: marked, and why. */
function useMissingMark(field: NoteCheckedField, isMissing: boolean) {
  const id = useId()
  return {
    id: isMissing ? id : null,
    status: isMissing ? { status: { type: 'error' as const } } : {},
    error: isMissing && <FieldError id={id}>{MISSING_COPY[field]}</FieldError>,
  }
}

/** The notice under a text another tab changed; a choice saves that text. */
function bindConflictNotices(
  { content, editContent }: NoteForm,
  conflicts: readonly NoteConflict[],
  onResolveConflict: (field: NoteTextField) => void,
) {
  return (field: NoteTextField) => {
    const conflict = conflicts.find((entry) => entry.field === field)
    if (conflict === undefined) {
      return null
    }
    const choose = (text: string) => {
      onResolveConflict(field)
      editContent({ [field]: text })
    }
    return (
      <NoteConflictNotice
        conflict={conflict}
        onKeepMine={() => {
          choose(content[field])
        }}
        onTakeTheirs={() => {
          choose(conflict.text)
        }}
      />
    )
  }
}

/** The summary, with what is wrong with it and what another tab did to it. */
function NoteSummaryField({
  fieldRef,
  value,
  isMissing,
  notice,
  onFocus,
  onChange,
}: {
  fieldRef: RefObject<HTMLTextAreaElement | null> | undefined
  value: string
  isMissing: boolean
  notice: ReactNode
  onFocus: () => void
  onChange: (summary: string) => void
}) {
  const help = useId()
  const missing = useMissingMark('summary', isMissing)
  return (
    <VStack gap={1.5}>
      <TextArea
        {...(fieldRef !== undefined && { ref: fieldRef })}
        label={FIELD_COPY.summary}
        onFocus={onFocus}
        aria-describedby={missing.id === null ? help : `${missing.id} ${help}`}
        {...missing.status}
        value={value}
        rows={2}
        onChange={onChange}
      />
      {missing.error}
      {notice}
      <Text id={help} type="supporting" size="xsm" color="secondary">
        {FIELD_COPY.summaryHelp}
      </Text>
    </VStack>
  )
}

/**
 * The note's texts in one locale: the toolbar beside the view switch, then
 * title, summary and Markdown body. `preview` takes the fields' place.
 */
export function NoteTextFields({
  form,
  viewSwitch,
  preview,
  onFocusField,
  missingFields = [],
  fieldRefs,
  conflicts = [],
  onResolveConflict = () => undefined,
}: {
  /** Texts another tab changed while this one typed them (NotaConflitto). */
  conflicts?: readonly NoteConflict[]
  onResolveConflict?: (field: NoteTextField) => void
  /** The fields a row of Controlli leads to. */
  fieldRefs?: {
    title: RefObject<HTMLInputElement | null>
    summary: RefObject<HTMLTextAreaElement | null>
  }
  onFocusField: (field: NoteTextField) => void
  /** The texts a publish the checks stopped found missing: each is marked. */
  missingFields?: readonly NoteCheckedField[]
  form: NoteForm
  viewSwitch: ReactNode
  preview: ReactNode
}) {
  const { content, editContent } = form
  const textarea = useRef<HTMLTextAreaElement>(null)
  const insert = useMarkdownInsert(textarea, form)
  const showConflictNotice = bindConflictNotices(
    form,
    conflicts,
    onResolveConflict,
  )
  const bodyHelp = useId()
  const missingTitle = useMissingMark('title', missingFields.includes('title'))
  return (
    <>
      <HStack gap={2} align="center" justify="between" wrap="wrap">
        {preview === null ? <MarkdownToolbar onInsert={insert} /> : <HStack />}
        {viewSwitch}
      </HStack>
      {preview ?? (
        <>
          {/* The mark sits under the field, as the summary's does. */}
          <VStack gap={1.5}>
            <TextInput
              {...(fieldRefs !== undefined && { ref: fieldRefs.title })}
              label={FIELD_COPY.title}
              {...(missingTitle.id !== null && {
                'aria-describedby': missingTitle.id,
              })}
              {...missingTitle.status}
              onFocus={() => {
                onFocusField('title')
              }}
              value={content.title}
              onChange={(title) => {
                editContent({ title })
              }}
            />
            {missingTitle.error}
          </VStack>
          {showConflictNotice('title')}
          <NoteSummaryField
            fieldRef={fieldRefs?.summary}
            value={content.summary}
            isMissing={missingFields.includes('summary')}
            notice={showConflictNotice('summary')}
            onFocus={() => {
              onFocusField('summary')
            }}
            onChange={(summary) => {
              editContent({ summary })
            }}
          />
          <VStack gap={1.5} className="flex-1">
            <TextArea
              ref={textarea}
              label={FIELD_COPY.body}
              onFocus={() => {
                onFocusField('body')
              }}
              aria-describedby={bodyHelp}
              value={content.body}
              // Its least height, 330px; it takes the rest of the screen.
              rows={13}
              // The field wraps its box twice; each layer passes the height down.
              containerClassName="flex-1 *:last:flex *:last:flex-1 *:last:flex-col *:last:min-h-82.5"
              controlClassName="flex! flex-1 flex-col *:flex-1 *:text-note-source"
              onChange={(body) => {
                editContent({ body })
              }}
            />
            {showConflictNotice('body')}
            <Text id={bodyHelp} type="supporting" size="xsm" color="secondary">
              {FIELD_COPY.bodyHelp}
            </Text>
          </VStack>
        </>
      )}
    </>
  )
}
