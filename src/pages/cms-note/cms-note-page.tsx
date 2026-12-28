import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { HeldTexts } from '../../entities/draft/held-texts'
import { noteDraftQueryOptions } from '../../entities/note/note-draft'
import { useNotePublishing } from '../../features/publish-note/use-note-publishing'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsEmpty, CmsLoading } from '../../shared/ui/cms/cms-states'
import { BackToNotes } from './note-header'
import type { NotePanelId } from './note-panels'
import { NoteWorkspace } from './note-workspace'

const EDITOR_COPY = CMS_MESSAGES.notes.editor

/** `/cms/note/<key>`: edit one note, saved as you type, and publish it. */
export function CmsNotePage({ noteKey }: { noteKey: string }) {
  // Keyed by note: nothing of one note reaches the next.
  return <NoteScreen key={noteKey} noteKey={noteKey} />
}

function NoteScreen({ noteKey }: { noteKey: string }) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  const [panel, setPanel] = useState<NotePanelId | null>(null)
  const publishing = useNotePublishing(noteKey)
  const draft = useQuery(noteDraftQueryOptions(noteKey, locale))

  if (draft.isSuccess && draft.data !== null) {
    return (
      // Keyed by locale: each locale saves its own edits. A refused slug
      // outlives it: the slug is the same in every locale.
      <HeldTexts scope="shared">
        <NoteWorkspace
          key={locale}
          noteKey={noteKey}
          draft={draft.data}
          locale={locale}
          onLocaleChange={setLocale}
          panel={panel}
          onPanelChange={setPanel}
          publishing={publishing}
        />
      </HeldTexts>
    )
  }
  return (
    <>
      <BackToNotes />
      {draft.isPending && <CmsLoading />}
      {draft.isError && (
        <CmsNotice tone="err">{EDITOR_COPY.errorTitle}</CmsNotice>
      )}
      {draft.isSuccess && <CmsEmpty title={EDITOR_COPY.notFoundTitle} />}
    </>
  )
}
