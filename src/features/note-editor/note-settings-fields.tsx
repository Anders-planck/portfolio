import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useId } from 'react'

import { RefusingTextInput } from '../../entities/draft/refusing-text-input'
import { isNoteTopic, NOTE_TOPICS } from '../../entities/note/note-topics'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { CmsList } from '../../shared/ui/cms/cms-list'
import type { NoteForm } from './use-note-form'

const NOTES_COPY = CMS_MESSAGES.notes
const FIELD_COPY = NOTES_COPY.editor.fields
/** What the publish rule takes (`convex/model/notes/noterule.ts`). */
const NOTE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const TOPIC_OPTIONS = NOTE_TOPICS.map((topic) => ({
  value: topic,
  label: NOTES_COPY.topics[topic],
}))

/** A project the note can be linked to. */
export interface LinkableProject {
  key: string
  title: string
}

function LinkedProjects({
  projects,
  linkedKeys,
  onChange,
}: {
  projects: readonly LinkableProject[]
  linkedKeys: readonly string[]
  onChange: (keys: string[]) => void
}) {
  return (
    <VStack gap={1.5}>
      <Text type="body" size="sm" weight="semibold">
        {FIELD_COPY.linkedProjects}
      </Text>
      {projects.length === 0 ? (
        <Text color="secondary">{FIELD_COPY.noProjects}</Text>
      ) : (
        <CmsList label={FIELD_COPY.linkedProjects}>
          {projects.map((project) => (
            <HStack
              as="li"
              key={project.key}
              align="center"
              className="bg-surface min-h-11 px-3.5 pointer-coarse:*:-my-px pointer-coarse:last:*:my-0"
            >
              <CheckboxInput
                label={project.title}
                // Under a finger its box is 44px: the row stays in the middle.
                className="flex flex-col justify-center *:gap-3.5"
                value={linkedKeys.includes(project.key)}
                onChange={(isLinked) => {
                  onChange(
                    isLinked
                      ? [...linkedKeys, project.key]
                      : linkedKeys.filter((key) => key !== project.key),
                  )
                }}
              />
            </HStack>
          ))}
        </CmsList>
      )}
      <Text type="supporting" size="xsm" color="secondary">
        {FIELD_COPY.linkedProjectsHelp}
      </Text>
    </VStack>
  )
}

/** Where and how the note appears: addresses, topic and linked projects. */
export function NoteSettingsFields({
  form: { fields, content, editFields, editContent },
  linkableProjects,
}: {
  form: NoteForm
  linkableProjects: readonly LinkableProject[]
}) {
  const slugHelp = useId()
  const seoSlugHelp = useId()
  return (
    <>
      <VStack gap={1.5}>
        <RefusingTextInput
          label={FIELD_COPY.slug}
          aria-describedby={slugHelp}
          value={fields.slug}
          isAccepted={(slug) => NOTE_SLUG.test(slug)}
          refusal={CMS_MESSAGES.checks.findings['note-slug']}
          onChange={(slug) => {
            editFields({ slug })
          }}
        />
        <Text id={slugHelp} type="supporting" size="xsm" color="secondary">
          {CMS_NOTE_MESSAGES.editor.slugHelp(fields.slug)}
        </Text>
      </VStack>
      <VStack gap={1.5}>
        <TextInput
          label={FIELD_COPY.seoSlug}
          aria-describedby={seoSlugHelp}
          value={content.seoSlug}
          onChange={(seoSlug) => {
            editContent({ seoSlug })
          }}
        />
        <Text id={seoSlugHelp} type="supporting" size="xsm" color="secondary">
          {FIELD_COPY.seoSlugHelp}
        </Text>
      </VStack>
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
      <LinkedProjects
        projects={linkableProjects}
        linkedKeys={fields.linkedProjectKeys}
        onChange={(linkedProjectKeys) => {
          editFields({ linkedProjectKeys })
        }}
      />
    </>
  )
}
