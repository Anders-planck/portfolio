import { Heading } from '@astryxdesign/core/Heading'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { VStack } from '@astryxdesign/core/Stack'
import { useEffect, useRef, useState } from 'react'

import {
  isSavedDraftUsable,
  type SaveState,
} from '../../entities/draft/use-draft-autosave'
import { NoteBody } from '../../entities/note/note-body'
import type { EditableNote } from '../../entities/note/note-draft'
import { toBlocksBeside } from '../../entities/release/publish-blocked-notice'
import {
  type NoteCheckedField,
  type NoteTextField,
  NoteTextFields,
} from '../../features/note-editor/note-text-fields'
import { useNoteAutosave } from '../../features/note-editor/use-note-autosave'
import { useNoteForm } from '../../features/note-editor/use-note-form'
import type { NotePublishing } from '../../features/publish-note/use-note-publishing'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import type { Locale } from '../../shared/i18n/locale'
import { NoteHeader } from './note-header'
import {
  type NotePanelId,
  NotePublicationPanel,
  NoteSettingsPanel,
} from './note-panels'
import { toMissingFieldIn } from './to-missing-field-in'

const COPY = CMS_NOTE_MESSAGES.editor

/** "Anteprima": the saved draft as the site renders it. */
function SavedPreview({
  blocks,
  locale,
}: {
  blocks: EditableNote['preview']['blocks']
  locale: Locale
}) {
  return (
    <VStack gap={4} className="min-w-0 overflow-x-auto">
      <Heading level={2}>{CMS_MESSAGES.notes.editor.previewSection}</Heading>
      <NoteBody blocks={blocks} locale={locale} />
    </VStack>
  )
}

function ViewSwitch({
  isPreview,
  onChange,
}: {
  isPreview: boolean
  onChange: (isPreview: boolean) => void
}) {
  return (
    <SegmentedControl
      label={COPY.view}
      value={isPreview ? 'preview' : 'write'}
      onChange={(value) => {
        onChange(value === 'preview')
      }}
    >
      <SegmentedControlItem value="write" label={COPY.write} />
      <SegmentedControlItem value="preview" label={COPY.preview} />
    </SegmentedControl>
  )
}

/**
 * A row of Controlli led here: its field takes the focus once the panel,
 * which gives the focus back to its opener, is gone.
 */
function useReachField(panel: NotePanelId | null) {
  const title = useRef<HTMLInputElement>(null)
  const summary = useRef<HTMLTextAreaElement>(null)
  const [reaching, setReaching] = useState<NoteCheckedField | null>(null)
  useEffect(() => {
    if (reaching !== null && panel === null) {
      const field = reaching === 'title' ? title.current : summary.current
      field?.focus()
      setReaching(null)
    }
  }, [reaching, panel])
  return { fieldRefs: { title, summary }, reach: setReaching }
}

/**
 * Not saved, or a conflict waiting for a choice in any language: publishing
 * takes every language, so neither text is published.
 */
function isPublishBlocked(
  saveState: SaveState,
  pausedLocales: readonly Locale[],
) {
  return !isSavedDraftUsable(saveState) || pausedLocales.length > 0
}

interface NoteWorkspaceProps {
  noteKey: string
  draft: EditableNote
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  panel: NotePanelId | null
  onPanelChange: (panel: NotePanelId | null) => void
  publishing: NotePublishing
  /** Texts changed in another tab, held above the editor for a choice. */
  paused: Parameters<typeof useNoteAutosave>[3]
  /** The languages with a text paused for a choice, this one included. */
  pausedLocales: readonly Locale[]
}

/**
 * One locale of a note: the header, the texts with their autosave, and in
 * the panel the settings or the publication.
 */
export function NoteWorkspace({
  noteKey,
  draft,
  locale,
  onLocaleChange,
  panel,
  onPanelChange,
  publishing,
  paused,
  pausedLocales,
}: NoteWorkspaceProps) {
  const { saveState, queueEdit, retry, resolveConflict } = useNoteAutosave(
    noteKey,
    locale,
    draft.savedAt,
    paused,
  )
  const form = useNoteForm({
    draft,
    locale,
    saveState,
    queueEdit,
    pausedTexts: paused.texts,
  })
  const [isPreview, setIsPreview] = useState(false)
  // The text last written in, which the assistant works on.
  const [assistedField, setAssistedField] = useState<NoteTextField>('body')
  const close = () => {
    onPanelChange(null)
  }
  const { fieldRefs, reach } = useReachField(panel)

  return (
    <>
      <NoteHeader
        draft={draft}
        title={form.content.title}
        locale={locale}
        onLocaleChange={onLocaleChange}
        saveState={saveState}
        onRetry={retry}
        onOpen={onPanelChange}
      />
      <NoteTextFields
        form={form}
        fieldRefs={fieldRefs}
        conflicts={paused.texts}
        onResolveConflict={resolveConflict}
        missingFields={toBlocksBeside(
          publishing.publishState,
          draft.findings,
        ).flatMap((finding) => toMissingFieldIn(finding, locale) ?? [])}
        onFocusField={setAssistedField}
        viewSwitch={
          <ViewSwitch isPreview={isPreview} onChange={setIsPreview} />
        }
        preview={
          isPreview ? (
            <SavedPreview blocks={draft.preview.blocks} locale={locale} />
          ) : null
        }
      />
      {panel === 'settings' && (
        <NoteSettingsPanel
          noteKey={noteKey}
          locale={locale}
          draft={draft}
          form={form}
          assistedField={assistedField}
          onPublication={() => {
            onPanelChange('publication')
          }}
          onClose={close}
        />
      )}
      {panel === 'publication' && (
        <NotePublicationPanel
          noteKey={noteKey}
          draft={draft}
          publishing={publishing}
          isPublishDisabled={isPublishBlocked(saveState, pausedLocales)}
          pausedIn={pausedLocales.find((other) => other !== locale) ?? null}
          locale={locale}
          onReach={(field) => {
            // The preview hides the fields: the field comes back with them.
            setIsPreview(false)
            reach(field)
            close()
          }}
          onClose={close}
        />
      )}
    </>
  )
}
