import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { useState } from 'react'

import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'

/** One item per line, as many and as long as the page holds; an empty line is no item. */
function toLinesFromText(
  text: string,
  maxLines: number,
  maxLength: number,
): string[] {
  return text
    .split('\n')
    .filter((line) => line.trim() !== '')
    .slice(0, maxLines)
    .map((line) => line.slice(0, maxLength))
}

/**
 * A list of short texts written one per line (bullets, tags). It keeps the
 * text as typed, so a new empty line stays while the next item is written;
 * the items handed back leave empty lines out and never pass the server's
 * limits, so a save is never refused for size. Text beyond them is cut at
 * once and the hint says what the limits are.
 */
export function LinesInput({
  label,
  lines,
  maxLines,
  maxLength,
  onChange,
}: {
  label: string
  lines: readonly string[]
  maxLines: number
  maxLength: number
  onChange: (lines: string[]) => void
}) {
  const [text, setText] = useState(() => lines.join('\n'))
  return (
    <>
      <TextArea
        label={label}
        value={text}
        onChange={(value) => {
          const kept = toLinesFromText(value, maxLines, maxLength)
          const isOverLimits =
            value.split('\n').filter((line) => line.trim() !== '').length >
              maxLines ||
            value.split('\n').some((line) => line.length > maxLength)
          setText(isOverLimits ? kept.join('\n') : value)
          onChange(kept)
        }}
      />
      <Text type="supporting">
        {CMS_PERCORSO_MESSAGES.editor.linesHint(maxLines, maxLength)}
      </Text>
    </>
  )
}
