import { TextInput } from '@astryxdesign/core/TextInput'

import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { FieldHint } from '../../shared/ui/field-hint'

const PAGES_COPY = CMS_HOME_MESSAGES.pages

/** A chapter label (eyebrow, index name) with its count, red past the limit. */
export function ChapterLabelInput({
  label,
  value,
  maxLength,
  toHint = (count) => count,
  onChange,
}: {
  label: string
  value: string
  maxLength: number
  /** The hint around the count, where the field says more. */
  toHint?: (count: string) => string
  onChange: (value: string) => void
}) {
  const isTooLong = value.length > maxLength
  return (
    <FieldHint
      hint={
        isTooLong
          ? CMS_MESSAGES.field.overLimit(value.length, maxLength)
          : toHint(PAGES_COPY.labelCount(value.length, maxLength))
      }
      isError={isTooLong}
    >
      {(hintId) => (
        <TextInput
          label={label}
          value={value}
          aria-describedby={hintId}
          // Invalid, and red: the message is the hint under it.
          {...(isTooLong && { status: { type: 'error' } })}
          onChange={onChange}
        />
      )}
    </FieldHint>
  )
}
