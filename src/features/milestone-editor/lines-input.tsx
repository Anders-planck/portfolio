import { TextArea } from '@astryxdesign/core/TextArea'
import { useState } from 'react'

/** One item per line; an empty line is no item. */
function toLinesFromText(text: string): string[] {
  return text.split('\n').filter((line) => line.trim() !== '')
}

/**
 * A list of short texts written one per line (bullets, tags). It keeps the
 * text as typed, so a new empty line stays while the next item is written;
 * the items handed back leave empty lines out.
 */
export function LinesInput({
  label,
  lines,
  onChange,
}: {
  label: string
  lines: readonly string[]
  onChange: (lines: string[]) => void
}) {
  const [text, setText] = useState(() => lines.join('\n'))
  return (
    <TextArea
      label={label}
      value={text}
      onChange={(value) => {
        setText(value)
        onChange(toLinesFromText(value))
      }}
    />
  )
}
