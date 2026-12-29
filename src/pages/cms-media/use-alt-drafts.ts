import { useRef, useState } from 'react'

import type {
  AltSaveOutcome,
  MediaEntry,
} from '../../entities/media/media-library-query-options'
import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import type { Locale } from '../../shared/i18n/locale'

export type SaveState =
  | 'unchanged'
  | 'saved'
  | 'refused-empty'
  | 'refused-reserved-term'
  | 'refused-too-long'
  | 'failed'

interface AltDraft {
  text: string
  /** The saved alt the text was typed over. */
  base: string
  /** The text last sent to the backend. */
  sent: string | null
  saveState: SaveState
}

export type SaveAlt = (edit: {
  mediaId: MediaEntry['mediaId']
  locale: Locale
  alt: string
}) => Promise<AltSaveOutcome>

/** One field of one image: which, and the alt the backend has now. */
export interface AltSlot {
  mediaId: MediaEntry['mediaId']
  locale: Locale
  savedAlt: string
}

/** One language's alt of an image, with what the backend holds for it. */
export function toAltSlot(entry: MediaEntry, locale: Locale): AltSlot {
  return {
    mediaId: entry.mediaId,
    locale,
    savedAlt: entry.alts.find((record) => record.locale === locale)?.alt ?? '',
  }
}

/** Longer than the backend keeps: it stays in the field and is not sent. */
export function isAltOverLimit(text: string, maxAltLength: number) {
  return text.length > maxAltLength
}

function toSaveState(outcome: AltSaveOutcome): SaveState {
  if (outcome.kind === 'saved') {
    return 'saved'
  }
  return outcome.reason === 'empty' ? 'refused-empty' : 'refused-reserved-term'
}

function toKey({ mediaId, locale }: Omit<AltSlot, 'savedAlt'>) {
  return `${mediaId}:${locale}`
}

type Drafts = Readonly<Record<string, AltDraft>>

/**
 * Where the drafts are kept, with what leaving the screen reads
 * (`use-alt-leave-guard.ts`): the drafts as they are written, before a
 * redraw; the field each is (a draft is keyed by a string, the field by
 * ids); and the save of each field on its way, so that leaving waits for it.
 */
function useDraftStore() {
  const [drafts, setDrafts] = useState<Drafts>({})
  const latest = useRef(drafts)
  const fields = useRef(new Map<string, Omit<AltSlot, 'savedAlt'>>())
  const pending = useRef(new Map<string, Promise<SaveState>>())
  const update = (change: (all: Drafts) => Drafts) => {
    latest.current = change(latest.current)
    setDrafts(latest.current)
  }
  return {
    drafts,
    update,
    readLatest: (slot: AltSlot) => latest.current[toKey(slot)],
    write: (slot: AltSlot, draft: AltDraft) => {
      fields.current.set(toKey(slot), slot)
      update((all) => ({ ...all, [toKey(slot)]: draft }))
    },
    track: (slot: AltSlot, saving: Promise<SaveState>) => {
      pending.current.set(toKey(slot), saving)
      return saving
    },
    keptFields: () => [...fields.current.values()],
    sending: (slot: AltSlot) => pending.current.get(toKey(slot)),
  }
}

/**
 * The alt texts being written, kept by the page: what was typed, and how its
 * save went, survive closing the panel or opening another image. A text is
 * dropped as soon as the alt is written elsewhere (the assistant, an undo).
 * One hook for all of it: editing, saving, reviewing and what leaving reads
 * all go through the same drafts, and split apart each would need them all.
 */
export function useAltDrafts(onSaveAlt: SaveAlt, maxAltLength: number) {
  const store = useDraftStore()
  const { drafts, update, write } = store
  const takeRefusal = useBackendRefusal()

  const read = (slot: AltSlot): AltDraft => {
    const draft = store.readLatest(slot)
    const isCurrent =
      draft !== undefined &&
      (slot.savedAlt === draft.base || slot.savedAlt === draft.sent?.trim())
    return isCurrent
      ? draft
      : {
          text: slot.savedAlt,
          base: slot.savedAlt,
          sent: null,
          saveState: 'unchanged',
        }
  }

  const edit = (slot: AltSlot, text: string) => {
    const draft = read(slot)
    // The saved text typed back has nothing left to save, or to be refused.
    const saveState =
      text.trim() === slot.savedAlt ? 'unchanged' : draft.saveState
    write(slot, { ...draft, text, base: slot.savedAlt, saveState })
  }

  const send = async (slot: AltSlot): Promise<SaveState> => {
    const draft = read(slot)
    const { mediaId, locale } = slot
    write(slot, { ...draft, sent: draft.text })
    // A newer text may be on its way: only its own answer speaks for it.
    const settle = (saveState: SaveState) => {
      update((all) => {
        const current = all[toKey(slot)]
        return current?.sent === draft.text
          ? { ...all, [toKey(slot)]: { ...current, saveState } }
          : all
      })
      return saveState
    }
    try {
      return settle(
        toSaveState(await onSaveAlt({ mediaId, locale, alt: draft.text })),
      )
    } catch (error) {
      // Only a lost save is shown here; a backend refusal goes to the route.
      return takeRefusal(error) ? 'failed' : settle('failed')
    }
  }
  const save = (slot: AltSlot) => store.track(slot, send(slot))

  /** Saves what was typed and not sent yet (leaving the field or the panel). */
  const commit = (slot: AltSlot) => {
    const { text, sent, saveState } = read(slot)
    const isSent = text === sent && saveState !== 'failed'
    // The backend refuses it: kept here, whole, until it is shortened.
    if (text.trim().length > maxAltLength) {
      write(slot, { ...read(slot), saveState: 'refused-too-long' })
    } else if (text.trim() !== slot.savedAlt && !isSent) {
      void save(slot)
    }
  }

  /** Saves the alt as it is, which marks it reviewed; the typed text stays. */
  const markReviewed = async ({ mediaId, locale, savedAlt }: AltSlot) => {
    try {
      await onSaveAlt({ mediaId, locale, alt: savedAlt })
    } catch (error) {
      if (!takeRefusal(error)) {
        const slot = { mediaId, locale, savedAlt }
        write(slot, { ...read(slot), saveState: 'failed' })
      }
    }
  }

  /**
   * True when a text of this image failed to reach the backend. One over the
   * limit is not counted: its panel says so (MediaLimite), its row keeps the
   * alt's state.
   */
  const hasUnsaved = (mediaId: MediaEntry['mediaId']) =>
    Object.entries(drafts).some(
      ([key, draft]) =>
        key.startsWith(`${mediaId}:`) &&
        !['saved', 'unchanged', 'refused-too-long'].includes(draft.saveState),
    )

  return {
    read,
    edit,
    commit,
    markReviewed,
    hasUnsaved,
    save,
    /** The field of every text typed while the screen is open. */
    keptFields: store.keptFields,
    /** The save of this field on its way, if one is. */
    sending: store.sending,
  }
}

export type AltDrafts = ReturnType<typeof useAltDrafts>
