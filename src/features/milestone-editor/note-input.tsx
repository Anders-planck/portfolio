import { TextInput } from '@astryxdesign/core/TextInput'
import { useEffect, useState } from 'react'

import { useEntryError } from '../../entities/draft/entry-errors'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { FieldHint } from '../../shared/ui/field-hint'
import type { KeptTexts } from './lines-input'

const COPY = CMS_PERCORSO_MESSAGES.editor

/**
 * The line under the role. Like the lists, one over its limit is never cut and
 * never saved: the field says so, and the saved one stays until it fits.
 */
export function NoteInput({
  note,
  maxLength,
  onChange,
  keep,
}: {
  note: string
  maxLength: number
  onChange: (note: string) => void
  keep: KeptTexts | undefined
}) {
  const [state, setState] = useState(() => {
    const kept = keep?.store.get(keep.id)
    return { seen: note, text: kept?.base === note ? kept.text : note }
  })
  // Saved elsewhere: show it.
  if (state.seen !== note) {
    setState({ seen: note, text: note })
  }
  const { text } = state
  const isOverLimit = text.length > maxLength
  const onEntryError = useEntryError(COPY.fields.note)
  useEffect(() => {
    onEntryError(isOverLimit ? 'over-limit' : null)
  }, [isOverLimit, onEntryError])

  return (
    <FieldHint hint={COPY.noteCount(text.length, maxLength)}>
      {(hintId) => (
        <TextInput
          label={COPY.fields.note}
          value={text}
          aria-describedby={hintId}
          {...(isOverLimit && {
            status: {
              type: 'error' as const,
              message: COPY.noteOverLimit(maxLength),
            },
          })}
          onChange={(value) => {
            setState({ seen: note, text: value })
            if (value.length <= maxLength) {
              keep?.store.delete(keep.id)
              onChange(value)
            } else {
              keep?.store.set(keep.id, { base: note, text: value })
            }
          }}
        />
      )}
    </FieldHint>
  )
}
