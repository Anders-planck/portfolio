import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { MultiSelector } from '@astryxdesign/core/MultiSelector'
import { Section } from '@astryxdesign/core/Section'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { type ReactNode, useState } from 'react'

import type {
  NoteContent,
  NoteEdit,
  NoteFields,
} from '../../entities/note/note-draft'
import { isNoteTopic, NOTE_TOPICS } from '../../entities/note/note-topics'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'

const NOTES_COPY = CMS_MESSAGES.notes
const FIELD_COPY = NOTES_COPY.editor.fields

const TOPIC_OPTIONS = NOTE_TOPICS.map((topic) => ({
  value: topic,
  label: NOTES_COPY.topics[topic],
}))

/** A project the note can be linked to. */
export interface LinkableProject {
  key: string
  title: string
}

/** The requests the AI assistant can offer beside a note's text. */
export type NoteAssistantMode =
  'rewrite' | 'shorten' | 'clarity' | 'verify-claims' | 'title' | 'repetitions'

/** What the form asks of the AI assistant beside one of its texts. */
export interface NoteAssistantRequest {
  field: 'title' | 'summary' | 'body'
  modes: readonly NoteAssistantMode[]
  currentText: string
  /** Puts a text in the field; the form then saves it. */
  onApply: (text: string) => void
}

const SUMMARY_MODES: readonly NoteAssistantMode[] = [
  'rewrite',
  'shorten',
  'clarity',
]
const BODY_MODES: readonly NoteAssistantMode[] = [
  'rewrite',
  'clarity',
  'repetitions',
  'verify-claims',
]
const TITLE_MODES: readonly NoteAssistantMode[] = ['title']

function ContentFields({
  content,
  editContent,
  renderAssistant,
}: {
  content: NoteContent
  editContent: (edit: Partial<NoteContent>) => void
  renderAssistant: ((request: NoteAssistantRequest) => ReactNode) | undefined
}) {
  return (
    <>
      <TextInput
        label={FIELD_COPY.title}
        value={content.title}
        onChange={(title) => {
          editContent({ title })
        }}
      />
      {renderAssistant?.({
        field: 'title',
        modes: TITLE_MODES,
        currentText: content.title,
        onApply: (title) => {
          editContent({ title })
        },
      })}
      <TextArea
        label={FIELD_COPY.summary}
        description={FIELD_COPY.summaryHelp}
        value={content.summary}
        onChange={(summary) => {
          editContent({ summary })
        }}
      />
      {renderAssistant?.({
        field: 'summary',
        modes: SUMMARY_MODES,
        currentText: content.summary,
        onApply: (summary) => {
          editContent({ summary })
        },
      })}
      <TextArea
        label={FIELD_COPY.body}
        description={FIELD_COPY.bodyHelp}
        value={content.body}
        rows={20}
        onChange={(body) => {
          editContent({ body })
        }}
      />
      {renderAssistant?.({
        field: 'body',
        modes: BODY_MODES,
        currentText: content.body,
        onApply: (body) => {
          editContent({ body })
        },
      })}
    </>
  )
}

/**
 * The note form in one locale: title, summary, Markdown body, and the
 * shared slug, topic and linked projects. It owns the values being typed
 * (LEN-05) and hands each change to `onEdit`; the CMS keys it by locale.
 */
export function NoteEditor({
  initialFields,
  initialContent,
  linkableProjects,
  onEdit,
  renderAssistant,
}: {
  initialFields: NoteFields
  initialContent: NoteContent
  linkableProjects: readonly LinkableProject[]
  onEdit: (edit: NoteEdit) => void
  /** The AI assistant of a text, shown under it; absent where there is none. */
  renderAssistant?: (request: NoteAssistantRequest) => ReactNode
}) {
  const [fields, setFields] = useState(initialFields)
  const [content, setContent] = useState(initialContent)

  const editFields = (edit: Partial<NoteFields>) => {
    setFields((current) => ({ ...current, ...edit }))
    onEdit({ fields: edit })
  }
  const editContent = (edit: Partial<NoteContent>) => {
    setContent((current) => ({ ...current, ...edit }))
    onEdit({ content: edit })
  }

  return (
    <VStack gap={8}>
      <Section>
        <FormLayout>
          <Heading level={2}>{NOTES_COPY.editor.contentSection}</Heading>
          <ContentFields
            content={content}
            editContent={editContent}
            renderAssistant={renderAssistant}
          />
        </FormLayout>
      </Section>
      <Section>
        <FormLayout>
          <Heading level={2}>{NOTES_COPY.editor.publicationSection}</Heading>
          <TextInput
            label={FIELD_COPY.slug}
            description={FIELD_COPY.slugHelp}
            value={fields.slug}
            onChange={(slug) => {
              editFields({ slug })
            }}
          />
          <TextInput
            label={FIELD_COPY.seoSlug}
            description={FIELD_COPY.seoSlugHelp}
            value={content.seoSlug}
            onChange={(seoSlug) => {
              editContent({ seoSlug })
            }}
          />
          <Selector
            label={FIELD_COPY.topic}
            options={TOPIC_OPTIONS}
            value={fields.topic}
            onChange={(value) => {
              if (isNoteTopic(value)) {
                editFields({ topic: value })
              }
            }}
          />
          <MultiSelector
            label={FIELD_COPY.linkedProjects}
            description={FIELD_COPY.linkedProjectsHelp}
            options={linkableProjects.map((project) => ({
              value: project.key,
              label: project.title,
            }))}
            emptyText={FIELD_COPY.noProjects}
            value={fields.linkedProjectKeys}
            onChange={(linkedProjectKeys) => {
              editFields({ linkedProjectKeys })
            }}
          />
        </FormLayout>
      </Section>
    </VStack>
  )
}
