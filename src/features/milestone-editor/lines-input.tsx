import { TextArea } from '@astryxdesign/core/TextArea'
import { useState } from 'react'

import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { FieldHint } from '../../shared/ui/field-hint'

/** One item per line; an empty line is no item. */
function toFilledLines(text: string): string[] {
  return text.split('\n').filter((line) => line.trim() !== '')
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
}: {
  label: string
  lines: readonly string[]
  maxLines: number
  maxLength: number
  rows?: number
  onChange: (lines: string[]) => void
}) {
  const [text, setText] = useState(() => lines.join('\n'))
  const filled = toFilledLines(text)
  const isOverLimits =
    filled.length > maxLines || filled.some((line) => line.length > maxLength)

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
            setText(value)
            const next = toFilledLines(value)
            if (
              next.length <= maxLines &&
              next.every((line) => line.length <= maxLength)
            ) {
              onChange(next)
            }
          }}
        />
      )}
    </FieldHint>
  )
}
