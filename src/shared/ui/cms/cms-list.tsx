import { Item } from '@astryxdesign/core/Item'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode, Ref } from 'react'

import { FieldError } from '../field-error'
import { CmsIcon } from './cms-icon'
import { useIsNarrowCms, useIsPhoneCms } from './use-cms-viewport'

/** The bordered box dense rows sit in. */
export function CmsList({
  label,
  children,
}: {
  /** Names the list for assistive technology when no heading does. */
  label?: string
  children: ReactNode
}) {
  return (
    <VStack
      as="ul"
      aria-label={label}
      className="divide-overlay-pressed border-border bg-surface m-0 shrink-0 list-none divide-y overflow-hidden rounded-lg border p-0"
    >
      {children}
    </VStack>
  )
}

export interface CmsRowProps {
  /** Before the title: a thumbnail, an icon circle, a number. */
  lead?: ReactNode
  title: ReactNode
  description?: ReactNode
  /** What is wrong with the row, under its description and never cut. */
  error?: string | null
  /** Between the text and the status, hidden on phones. */
  meta?: ReactNode
  /** A `CmsStatus`, a `Token`, or the row's own control. */
  end?: ReactNode
  /** A row that leads somewhere; `href` or `onClick` implies it. Never on phones. */
  hasChevron?: boolean
  href?: string
  onClick?: () => void
  isSelected?: boolean
  /** The title wraps at every width, inside a word too, instead of being cut. */
  isTitleWrapped?: boolean
  /** The row's element, for a page that brings it into view. */
  ref?: Ref<HTMLElement>
}

/**
 * What closes a row: the secondary datum, the state and the chevron; phones
 * show only the state. Astryx makes room for any element, an empty one too,
 * so a row with nothing to close it gets none.
 */
function toRowEnd(
  { meta, end }: Pick<CmsRowProps, 'meta' | 'end'>,
  isPhone: boolean,
  hasChevron: boolean,
): ReactNode {
  if (!end && (isPhone || (!meta && !hasChevron))) {
    return undefined
  }
  return (
    <HStack className="gap-3.5" align="center">
      {!isPhone && meta}
      {end}
      {hasChevron && !isPhone && (
        <HStack className="text-(--cms-faint-color)">
          <CmsIcon name="chevron" />
        </HStack>
      )}
    </HStack>
  )
}

/** The description, cut to the row's lines, and the error under it. */
function toRowDescription(
  description: ReactNode,
  error: string | null,
  lines: number,
): ReactNode {
  if (description === undefined) {
    return undefined
  }
  return (
    <>
      <Text type="supporting" color="secondary" maxLines={lines}>
        {description}
      </Text>
      {error !== null && <FieldError isRowLine>{error}</FieldError>}
    </>
  )
}

/** The props given, without the ones left out (Astryx takes no `undefined`). */
function toDefinedProps({
  ref,
  href,
  onClick,
}: {
  ref: Ref<HTMLElement> | undefined
  href: string | undefined
  onClick: (() => void) | undefined
}) {
  return {
    ...(ref === undefined ? {} : { ref }),
    ...(href === undefined ? {} : { href }),
    ...(onClick === undefined ? {} : { onClick }),
  }
}

const SELECTED_CLASS =
  'bg-(--cms-selected-color) inset-ring-2 inset-ring-(--cms-selected-ring) first:rounded-t-(--cms-list-inner-radius) last:rounded-b-(--cms-list-inner-radius)'

/** One dense row of a `CmsList`: the whole row is the link or the button. */
export function CmsRow({
  lead,
  title,
  description,
  error = null,
  meta,
  end,
  hasChevron,
  href,
  onClick,
  isSelected = false,
  isTitleWrapped,
  ref,
}: CmsRowProps) {
  const isPhone = useIsPhoneCms()
  const showsChevron = hasChevron ?? (href !== undefined || !!onClick)
  // Under 1100px the row wraps: nothing is cut.
  const lines = useIsNarrowCms() ? 0 : 1
  const titleText = isTitleWrapped
    ? { maxLines: 0, className: 'wrap-anywhere' }
    : { maxLines: lines }
  return (
    <Item
      as="li"
      isSelected={isSelected}
      {...toDefinedProps({ ref, href, onClick })}
      className={`${isSelected ? SELECTED_CLASS : 'bg-surface hover:bg-(--cms-row-hover)'} ${isPhone && showsChevron ? 'gap-2.5' : 'gap-3.5'} min-h-14.5 rounded-none px-3.5 py-2.25`}
      startContent={lead}
      label={
        <Text type="body" weight="semibold" {...titleText}>
          {title}
        </Text>
      }
      description={toRowDescription(description, error, lines)}
      endContent={toRowEnd({ meta, end }, isPhone, showsChevron)}
    />
  )
}
