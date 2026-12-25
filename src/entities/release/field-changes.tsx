import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import type { FunctionReturnType } from 'convex/server'
import { Fragment, useState } from 'react'

import type { api } from '../../../convex/_generated/api'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { toFieldLabel } from '../../shared/i18n/to-field-label'
import { toValueLabel } from '../../shared/i18n/to-value-label'

/** One field of a document that differs, in one locale (null: shared). */
export type FieldChange = FunctionReturnType<
  typeof api.publishing.getPendingChanges
>['documents'][number]['changes'][number]

const COPY = CMS_PUBLISHING_MESSAGES.diff

/** How many fields a long list opens with; the rest wait behind a button. */
const OPEN_FIELDS = 2

/**
 * What changed in a document, field by field and locale by locale, with the
 * text before and after (resolution 15). Shared by Pubblica (draft against
 * live) and Cronologia (version against the one before it).
 */
export function FieldChanges({ changes }: { changes: readonly FieldChange[] }) {
  const [showsAll, setShowsAll] = useState(false)
  // Three fields are shorter than two and a button.
  const shown =
    showsAll || changes.length <= OPEN_FIELDS + 1
      ? changes
      : changes.slice(0, OPEN_FIELDS)
  if (changes.length === 0) {
    return (
      <Text type="body" color="secondary">
        {COPY.none}
      </Text>
    )
  }
  return (
    <VStack className="gap-4.5">
      {shown.map((change) => (
        <VStack key={`${change.locale ?? 'shared'}:${change.field}`} gap={2}>
          <HStack justify="between" align="center" className="gap-2.5">
            <Text type="label" size="sm" weight="semibold">
              {toFieldLabel(change.field)}
            </Text>
            <Text type="body" size="xsm" color="secondary">
              {change.locale === null
                ? CMS_PUBLISHING_MESSAGES.sharedFields
                : CMS_PUBLISHING_MESSAGES.localeNames[change.locale]}
            </Text>
          </HStack>
          <Side
            sign="−"
            name={COPY.before}
            text={toText(change.field, change.before)}
            className="bg-error-muted/60"
          />
          <Side
            sign="+"
            name={COPY.after}
            text={toText(change.field, change.after)}
            className="bg-success-muted/70"
          />
          {hasLineBreak(change) && (
            <Text
              type="body"
              size="xsm"
              color="secondary"
              className="font-board-mark"
            >
              {COPY.lineBreakNote}
            </Text>
          )}
        </VStack>
      ))}
      {shown.length < changes.length && (
        <Button
          className="self-start"
          label={COPY.showOthers(String(changes.length - shown.length))}
          onClick={() => {
            setShowsAll(true)
          }}
        />
      )}
    </VStack>
  )
}

function toText(field: string, value: string | null) {
  return value === null ? null : toValueLabel(field, value)
}

function hasLineBreak({ before, after }: FieldChange) {
  return [before, after].some((text) => text?.includes('\n') === true)
}

/** A text with each line break shown as ↵, then made. */
function toLines(text: string) {
  return text.split('\n').map((line, position) => (
    // A line is known by its place in a text that never changes.
    <Fragment key={position}>
      {position > 0 && (
        <>
          <Text type="body" className="opacity-60 font-board-mark" aria-hidden>
            ↵
          </Text>
          <VisuallyHidden>{COPY.lineBreak}</VisuallyHidden>
          <br />
        </>
      )}
      {line}
    </Fragment>
  ))
}

function Side({
  sign,
  name,
  text,
  className,
}: {
  sign: string
  name: string
  text: string | null
  className: string
}) {
  return (
    <HStack
      align="start"
      className={`gap-1.5 rounded-sm px-3 py-2 ${className}`}
    >
      <Text type="body" weight="bold" className="w-3.5 shrink-0 leading-normal">
        <VisuallyHidden>{name}</VisuallyHidden>
        <Text type="body" weight="bold" aria-hidden>
          {sign}
        </Text>
      </Text>
      <Text
        type="body"
        className={`min-w-0 leading-normal wrap-anywhere ${text === null ? 'italic' : ''}`}
      >
        {text === null ? COPY.absent : toLines(text)}
      </Text>
    </HStack>
  )
}
