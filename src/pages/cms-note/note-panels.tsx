import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { useQuery } from '@tanstack/react-query'

import { formatNoteCount } from '../../entities/note/format-note-count'
import type { EditableNote } from '../../entities/note/note-draft'
import { NoteOutlineList } from '../../entities/note/note-outline-list'
import { toLongDate, toNoteStatus } from '../../entities/note/note-status'
import { toPublicationLabel } from '../../entities/note/to-publication-label'
import { projectChoicesQueryOptions } from '../../entities/project/project-draft'
import { NoteSettingsFields } from '../../features/note-editor/note-settings-fields'
import type { NoteTextField } from '../../features/note-editor/note-text-fields'
import type { NoteForm } from '../../features/note-editor/use-note-form'
import { PublishNoteControls } from '../../features/publish-note/publish-note-controls'
import type { NotePublishing } from '../../features/publish-note/use-note-publishing'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import type { Locale } from '../../shared/i18n/locale'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { NoteAssistants } from './note-assistants'
import { NoteChecks } from './note-checks'

const EDITOR_COPY = CMS_MESSAGES.notes.editor
const COPY = CMS_NOTE_MESSAGES.editor

export type NotePanelId = 'settings' | 'publication'

interface NotePanelProps {
  draft: EditableNote
  onClose: () => void
}

/** Where and how the note appears, its structure and the assistant. */
export function NoteSettingsPanel({
  noteKey,
  locale,
  draft: { preview },
  form,
  assistedField,
  onPublication,
  onClose,
}: NotePanelProps & {
  noteKey: string
  locale: Locale
  form: NoteForm
  assistedField: NoteTextField
  onPublication: () => void
}) {
  const projects = useQuery(projectChoicesQueryOptions())
  return (
    <CmsPanel
      isOpen
      itemKey="settings"
      title={COPY.settings}
      description={COPY.settingsDescription}
      onClose={onClose}
      footer={
        <Button
          size="lg"
          variant="primary"
          className="flex-1"
          label={COPY.goToPublication}
          onClick={onPublication}
        />
      }
    >
      {projects.isError && (
        <CmsNotice tone="err">
          {CMS_NOTE_MESSAGES.panel.projectsFailed}
        </CmsNotice>
      )}
      <NoteSettingsFields form={form} linkableProjects={projects.data ?? []} />
      <VStack gap={2}>
        <HStack justify="between" align="center" gap={2}>
          <Text type="body" size="sm" weight="semibold">
            {EDITOR_COPY.structureSection}
          </Text>
          <Text type="supporting" size="xsm" color="secondary">
            {EDITOR_COPY.readingSummary(
              formatNoteCount(preview.readingMinutes, 'it'),
              formatNoteCount(preview.wordCount, 'it'),
            )}
          </Text>
        </HStack>
        <NoteOutlineList outline={preview.outline} isCompact />
      </VStack>
      <NoteAssistants
        noteKey={noteKey}
        locale={locale}
        field={assistedField}
        form={form}
      />
    </CmsPanel>
  )
}

function toPublicationSentence(publication: EditableNote['publication']) {
  if (publication.kind === 'draft') {
    return COPY.notPublished
  }
  // A scheduled edit is said below, by the release (NotaProgrammata).
  return publication.kind === 'published'
    ? COPY.publishedOn(toLongDate(publication.publishedAt))
    : toPublicationLabel(publication)
}

/** When a scheduled release of the note goes online, if one waits. */
function toScheduledAt(publication: EditableNote['publication']) {
  if (publication.kind === 'scheduled') {
    return publication.scheduledAt
  }
  return publication.kind === 'published' ? publication.scheduledEditAt : null
}

/** The checks, then publish now or later. */
export function NotePublicationPanel({
  noteKey,
  draft: { publication, findings, revision },
  publishing,
  isPublishDisabled,
  pausedIn,
  locale,
  onReachSummary,
  onClose,
}: NotePanelProps & {
  noteKey: string
  publishing: NotePublishing
  isPublishDisabled: boolean
  pausedIn: Locale | null
  locale: Locale
  onReachSummary: () => void
}) {
  const status = toNoteStatus(publication)
  return (
    <CmsPanel
      isOpen
      itemKey="publication"
      title={EDITOR_COPY.publicationSection}
      description={toPublicationSentence(publication)}
      badge={<Token color={status.color} label={status.label} />}
      onClose={onClose}
    >
      <Heading level={3}>{EDITOR_COPY.checksSection}</Heading>
      <NoteChecks
        findings={findings}
        locale={locale}
        onReachSummary={onReachSummary}
      />
      <PublishNoteControls
        noteKey={noteKey}
        scheduledAt={toScheduledAt(publication)}
        publishing={publishing}
        revision={revision}
        isDisabled={isPublishDisabled}
        pausedIn={pausedIn}
        findings={findings}
      />
    </CmsPanel>
  )
}
