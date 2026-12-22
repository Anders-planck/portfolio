import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

import {
  FACE_NUMBERS,
  type MilestoneContent,
  type MilestoneEdit,
  type MilestoneFields,
} from '../../entities/milestone/milestone-draft'
import type { PercorsoEditorLimits } from '../../entities/percorso/percorso-query-options'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { LinesInput } from './lines-input'
import { MilestonePeriodFields } from './milestone-period-fields'

const EDITOR_COPY = CMS_PERCORSO_MESSAGES.editor

/**
 * One career step in one locale (story 29): its period and the face of the
 * Block it stands for (shared by every locale), then its role, short name,
 * line, bullets and tags. It owns the values being typed (LEN-05) and hands
 * each change to `onEdit`, which saves it; the CMS keys it by step and
 * locale.
 */
export function MilestoneEditor({
  initialFields,
  initialContent,
  limits,
  onEdit,
}: {
  initialFields: MilestoneFields
  initialContent: MilestoneContent
  limits: PercorsoEditorLimits
  onEdit: (edit: MilestoneEdit) => void
}) {
  const [fields, setFields] = useState(initialFields)
  const [content, setContent] = useState(initialContent)

  const editFields = (edit: Partial<MilestoneFields>) => {
    setFields((current) => ({ ...current, ...edit }))
    onEdit({ fields: edit })
  }
  const editContent = (edit: Partial<MilestoneContent>) => {
    setContent((current) => ({ ...current, ...edit }))
    onEdit({ content: edit })
  }

  return (
    <VStack gap={8}>
      <Section>
        <FormLayout>
          <Heading level={3}>{EDITOR_COPY.periodSection}</Heading>
          <MilestonePeriodFields
            startedOn={fields.startedOn}
            endedOn={fields.endedOn}
            limits={limits}
            onChange={editFields}
          />
          <Selector
            label={EDITOR_COPY.fields.faceNumber}
            value={String(fields.faceNumber)}
            options={FACE_NUMBERS.map((faceNumber) => ({
              value: String(faceNumber),
              label: EDITOR_COPY.face(String(faceNumber)),
            }))}
            onChange={(option) => {
              const faceNumber = FACE_NUMBERS.find(
                (candidate) => String(candidate) === option,
              )
              if (faceNumber !== undefined) {
                editFields({ faceNumber })
              }
            }}
          />
        </FormLayout>
      </Section>
      <MilestoneCopyFields
        content={content}
        limits={limits}
        onContentChange={editContent}
      />
    </VStack>
  )
}

/** The step's words in the locale being edited. */
function MilestoneCopyFields({
  content,
  limits,
  onContentChange,
}: {
  content: MilestoneContent
  limits: PercorsoEditorLimits
  onContentChange: (edit: Partial<MilestoneContent>) => void
}) {
  return (
    <Section>
      <FormLayout>
        <Heading level={3}>{EDITOR_COPY.copySection}</Heading>
        <TextInput
          label={EDITOR_COPY.fields.title}
          value={content.title}
          onChange={(title) => {
            onContentChange({ title })
          }}
        />
        <TextInput
          label={EDITOR_COPY.fields.faceLabel}
          value={content.faceLabel}
          onChange={(faceLabel) => {
            onContentChange({ faceLabel })
          }}
        />
        <TextInput
          label={EDITOR_COPY.fields.indexLabel}
          value={content.indexLabel}
          onChange={(indexLabel) => {
            onContentChange({ indexLabel })
          }}
        />
        <TextInput
          label={EDITOR_COPY.fields.percorsoTitle}
          value={content.percorsoTitle}
          onChange={(percorsoTitle) => {
            onContentChange({ percorsoTitle })
          }}
        />
        <TextArea
          label={EDITOR_COPY.fields.note}
          value={content.note}
          maxLength={limits.noteLength}
          onChange={(note) => {
            onContentChange({ note })
          }}
        />
        <LinesInput
          label={EDITOR_COPY.fields.bullets}
          lines={content.bullets}
          maxLines={limits.bullets}
          maxLength={limits.itemLength}
          onChange={(bullets) => {
            onContentChange({ bullets })
          }}
        />
        <LinesInput
          label={EDITOR_COPY.fields.tags}
          lines={content.tags}
          maxLines={limits.tags}
          maxLength={limits.itemLength}
          onChange={(tags) => {
            onContentChange({ tags })
          }}
        />
      </FormLayout>
    </Section>
  )
}
