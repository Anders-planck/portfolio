import { Grid } from '@astryxdesign/core/Grid'
import { Selector } from '@astryxdesign/core/Selector'
import { TextInput } from '@astryxdesign/core/TextInput'

import { useFollowedDraft } from '../../entities/draft/use-followed-draft'
import {
  FACE_NUMBERS,
  type MilestoneContent,
  type MilestoneEdit,
  type MilestoneFields,
} from '../../entities/milestone/milestone-draft'
import type { PercorsoEditorLimits } from '../../entities/percorso/percorso-query-options'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { FieldHint } from '../../shared/ui/field-hint'
import { type KeptTexts, LinesInput } from './lines-input'
import { MilestonePeriodFields } from './milestone-period-fields'
import { NoteInput } from './note-input'

const EDITOR_COPY = CMS_PERCORSO_MESSAGES.editor

/** What a publish the checks stopped says is missing, by field. */
export type MissingNames = Readonly<
  Partial<Record<'title' | 'faceLabel', string>>
>

const INDEX_FIELDS = [
  ['indexLabel', 'indexLabelHint'],
  ['percorsoTitle', 'percorsoTitleHint'],
] as const

/**
 * One career step in one locale (story 29): its period and the face of the
 * Block it stands for (shared by every locale), then its role, short name,
 * line, bullets and tags. It owns the values being typed (LEN-05) and hands
 * each change to `onEdit`, which saves it; the CMS keys it by step and
 * locale.
 */
export function MilestoneEditor({
  milestoneKey,
  initialFields,
  initialContent,
  limits,
  onEdit,
  onTitleChange,
  isSaved = true,
  keptTexts,
  missing = {},
}: {
  /** The step edited: what the page holds for it is kept under its key. */
  milestoneKey: string
  initialFields: MilestoneFields
  initialContent: MilestoneContent
  limits: PercorsoEditorLimits
  onEdit: (edit: MilestoneEdit) => void
  /** The title as it is typed: the panel is headed with it. */
  onTitleChange?: (title: string) => void
  /** Nothing typed here is waiting: take what was saved elsewhere. */
  isSaved?: boolean
  /** Where lists over their limits wait while another step is open. */
  keptTexts?: KeptTexts | undefined
  missing?: MissingNames | undefined
}) {
  const [fields, setFields] = useFollowedDraft(initialFields, isSaved)
  const [content, setContent] = useFollowedDraft(initialContent, isSaved)

  const editFields = (edit: Partial<MilestoneFields>) => {
    setFields(edit)
    onEdit({ fields: edit })
  }
  const editContent = (edit: Partial<MilestoneContent>) => {
    setContent(edit)
    onEdit({ content: edit })
    if (edit.title !== undefined) {
      onTitleChange?.(edit.title)
    }
  }

  return (
    <>
      <NameInput
        label={EDITOR_COPY.fields.title}
        value={content.title}
        missing={missing.title}
        onChange={(title) => {
          editContent({ title })
        }}
      />
      <Grid columns={2} gap={3} className="grid-cols-2">
        <NameInput
          label={EDITOR_COPY.fields.faceLabel}
          value={content.faceLabel}
          missing={missing.faceLabel}
          onChange={(faceLabel) => {
            editContent({ faceLabel })
          }}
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
      </Grid>
      <MilestonePeriodFields
        milestoneKey={milestoneKey}
        startedOn={fields.startedOn}
        endedOn={fields.endedOn}
        limits={limits}
        onChange={editFields}
      />
      <MilestoneCopyFields
        content={content}
        limits={limits}
        onContentChange={editContent}
        keptTexts={keptTexts}
      />
    </>
  )
}

/** The step's other words in the locale being edited. */
function MilestoneCopyFields({
  content,
  limits,
  onContentChange,
  keptTexts,
}: {
  keptTexts: KeptTexts | undefined
  content: MilestoneContent
  limits: PercorsoEditorLimits
  onContentChange: (edit: Partial<MilestoneContent>) => void
}) {
  return (
    <>
      <NoteInput
        note={content.note}
        maxLength={limits.noteLength}
        keep={keptTexts && { ...keptTexts, id: `${keptTexts.id}:note` }}
        onChange={(note) => {
          onContentChange({ note })
        }}
      />
      <LinesInput
        label={EDITOR_COPY.fields.bullets}
        lines={content.bullets}
        maxLines={limits.bullets}
        maxLength={limits.itemLength}
        rows={3}
        keep={keptTexts && { ...keptTexts, id: `${keptTexts.id}:bullets` }}
        onChange={(bullets) => {
          onContentChange({ bullets })
        }}
      />
      <LinesInput
        label={EDITOR_COPY.fields.tags}
        lines={content.tags}
        maxLines={limits.tags}
        maxLength={limits.itemLength}
        rows={2}
        keep={keptTexts && { ...keptTexts, id: `${keptTexts.id}:tags` }}
        onChange={(tags) => {
          onContentChange({ tags })
        }}
      />
      <Grid columns={2} gap={3} className="grid-cols-2">
        {INDEX_FIELDS.map(([field, hint]) => (
          <FieldHint key={field} hint={EDITOR_COPY[hint]}>
            {(hintId) => (
              <TextInput
                aria-describedby={hintId}
                label={EDITOR_COPY.fields[field]}
                value={content[field]}
                onChange={(value) => {
                  onContentChange({ [field]: value })
                }}
              />
            )}
          </FieldHint>
        ))}
      </Grid>
    </>
  )
}

/** A name the checks say is missing: red, with its message under it. */
function NameInput({
  label,
  value,
  missing,
  onChange,
}: {
  label: string
  value: string
  missing: string | undefined
  onChange: (value: string) => void
}) {
  return (
    <FieldHint hint={missing ?? null} isError>
      {(hintId) => (
        <TextInput
          label={label}
          value={value}
          aria-describedby={hintId}
          {...(missing !== undefined && { status: { type: 'error' } })}
          onChange={onChange}
        />
      )}
    </FieldHint>
  )
}
