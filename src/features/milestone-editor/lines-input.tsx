import { TextArea } from '@astryxdesign/core/TextArea'
import { useEffect, useState } from 'react'

import { useEntryError } from '../../entities/draft/entry-errors'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { FieldHint } from '../../shared/ui/field-hint'

/** One item per line; an empty line is no item. */
function toFilledLines(text: string): string[] {
  return text.split('\n').filter((line) => line.trim() !== '')
}

/** Typed lists not saved yet, each with the saved list it started from. */
export interface KeptTexts {
  store: Map<string, { base: string; text: string }>
  id: string
}

/**
 * A list of short texts written one per line (bullets, tags). It keeps the
 * text as typed, so a new empty line stays while the next item is written.
 * Text past the limits is never cut and never saved: the field shows the
 * limit error, and the last valid items stay the saved ones until it fits.
 * The hint (the limits) describes the field, so it is read with it.
 */
export function LinesInput({
  label,
  lines,
  maxLines,
  maxLength,
  rows,
  onChange,
  keep,
}: {
  label: string
  lines: readonly string[]
  maxLines: number
  maxLength: number
  rows?: number
  onChange: (lines: string[]) => void
  keep?: KeptTexts | undefined
}) {
  const saved = lines.join('\n')
  const [state, setState] = useState(() => {
    const kept = keep?.store.get(keep.id)
    return { seen: saved, text: kept?.base === saved ? kept.text : saved }
  })
  // Saved elsewhere, not the echo of what is typed here: show it.
  if (state.seen !== saved) {
    const isEcho = toFilledLines(state.text).join('\n') === saved
    setState({ seen: saved, text: isEcho ? state.text : saved })
  }
  const { text } = state
  const filled = toFilledLines(text)
  const isOverLimits =
    filled.length > maxLines || filled.some((line) => line.length > maxLength)
  const onEntryError = useEntryError(label)
  useEffect(() => {
    onEntryError(isOverLimits ? 'over-limits' : null)
  }, [isOverLimits, onEntryError])

  return (
    <FieldHint
      hint={CMS_PERCORSO_MESSAGES.editor.linesHint(maxLines, maxLength)}
    >
      {(hintId) => (
        <TextArea
          label={label}
          value={text}
          aria-describedby={hintId}
          {...(rows !== undefined && { rows })}
          {...(isOverLimits && {
            status: {
              type: 'error' as const,
              message: CMS_PERCORSO_MESSAGES.editor.linesOverLimit(
                maxLines,
                maxLength,
              ),
            },
          })}
          onChange={(value) => {
            setState({ seen: saved, text: value })
            const next = toFilledLines(value)
            if (
              next.length <= maxLines &&
              next.every((line) => line.length <= maxLength)
            ) {
              keep?.store.delete(keep.id)
              onChange(next)
            } else {
              keep?.store.set(keep.id, { base: saved, text: value })
            }
          }}
        />
      )}
    </FieldHint>
  )
}
