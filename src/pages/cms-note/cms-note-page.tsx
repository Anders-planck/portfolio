import { useQuery } from '@tanstack/react-query'
import { useCallback, useRef, useState } from 'react'

import { HeldTexts } from '../../entities/draft/held-texts'
import { useGuardedDraft } from '../../entities/draft/leave-guard'
import { noteDraftQueryOptions } from '../../entities/note/note-draft'
import type { PausedNoteText } from '../../features/note-editor/use-note-autosave'
import { useNotePublishing } from '../../features/publish-note/use-note-publishing'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { DEFAULT_LOCALE, type Locale, LOCALES } from '../../shared/i18n/locale'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsEmpty, CmsLoading } from '../../shared/ui/cms/cms-states'
import { BackToNotes } from './note-header'
import type { NotePanelId } from './note-panels'
import { NoteWorkspace } from './note-workspace'

const EDITOR_COPY = CMS_MESSAGES.notes.editor

const NO_PAUSED_TEXTS: readonly PausedNoteText[] = []

// A paused text is not saved by waiting: only the owner's choice saves it.
const nothingToSave = () => Promise.resolve(true)

/** `/cms/note/<key>`: edit one note, saved as you type, and publish it. */
export function CmsNotePage({ noteKey }: { noteKey: string }) {
  // Keyed by note: nothing of one note reaches the next.
  return <NoteScreen key={noteKey} noteKey={noteKey} />
}

type PausedTextsByLocale = Partial<Record<Locale, readonly PausedNoteText[]>>

/** The locales with a text waiting for the owner's choice. */
const toPausedLocales = (texts: PausedTextsByLocale) =>
  LOCALES.filter((each) => (texts[each]?.length ?? 0) > 0)

function NoteScreen({ noteKey }: { noteKey: string }) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  const [panel, setPanel] = useState<NotePanelId | null>(null)
  const publishing = useNotePublishing(noteKey)
  const draft = useQuery(noteDraftQueryOptions(noteKey, locale))
  // Texts changed in another tab wait here for a choice, per locale: the
  // editor under them remounts when the locale changes.
  const [pausedTexts, setPausedTexts] = useState<PausedTextsByLocale>({})
  // The same texts for the guard, set as they arrive: a save sent by leaving
  // reads them before the state redraws.
  const latestPausedTexts = useRef(pausedTexts)
  // Stable: the autosave saves at once when its callbacks change.
  const holdPausedTexts = useCallback(
    (texts: readonly PausedNoteText[]) => {
      latestPausedTexts.current = {
        ...latestPausedTexts.current,
        [locale]: texts,
      }
      setPausedTexts(latestPausedTexts.current)
    },
    [locale],
  )
  // Every locale's: the editor of a locale left behind is gone, its
  // conflict is not.
  const pausedLocales = toPausedLocales(pausedTexts)
  useGuardedDraft(nothingToSave, () => ({
    isWaiting: false,
    isHeldBack: toPausedLocales(latestPausedTexts.current).length > 0,
  }))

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
          paused={{
            texts: pausedTexts[locale] ?? NO_PAUSED_TEXTS,
            onChange: holdPausedTexts,
          }}
          pausedLocales={pausedLocales}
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
