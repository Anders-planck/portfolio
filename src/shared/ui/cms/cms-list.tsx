import { Item } from '@astryxdesign/core/Item'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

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
      className="divide-overlay-pressed border-border bg-surface m-0 list-none divide-y overflow-hidden rounded-lg border p-0"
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
  /** Between the text and the status, hidden on phones. */
  meta?: ReactNode
  /** A `CmsStatus`, or the row's own control. */
  status?: ReactNode
  /** A row that leads somewhere; `href` implies it. */
  hasChevron?: boolean
  href?: string
  onClick?: () => void
  isSelected?: boolean
}

/** What closes a row: the secondary datum, the state and the chevron. */
function RowEnd({
  meta,
  status,
  hasChevron,
}: Pick<CmsRowProps, 'meta' | 'status'> & { hasChevron: boolean }) {
  const isPhone = useIsPhoneCms()
  return (
    <HStack className="gap-3.5" align="center">
      {!isPhone && meta}
      {status}
      {hasChevron && (
        <HStack className="text-(--cms-faint-color)">
          <CmsIcon name="chevron" />
        </HStack>
      )}
    </HStack>
  )
}

/** One dense row of a `CmsList`: the whole row is the link or the button. */
export function CmsRow({
  lead,
  title,
  description,
  meta,
  status,
  hasChevron,
  href,
  onClick,
  isSelected = false,
}: CmsRowProps) {
  const isPhone = useIsPhoneCms()
  const showsChevron = hasChevron ?? (href !== undefined || !!onClick)
  // Under 1100px the row wraps: nothing is cut.
  const lines = useIsNarrowCms() ? 0 : 1
  return (
    <Item
      as="li"
      isSelected={isSelected}
      {...(href === undefined ? {} : { href })}
      {...(onClick === undefined ? {} : { onClick })}
      className="bg-surface min-h-14.5 gap-3.5 rounded-none px-3.5 py-2.25"
      startContent={lead}
      label={
        <Text type="body" weight="semibold" maxLines={lines}>
          {title}
        </Text>
      }
      description={
        description === undefined ? undefined : (
          <Text type="supporting" color="secondary" maxLines={lines}>
            {description}
          </Text>
        )
      }
      endContent={
        <RowEnd
          {...{ meta, status }}
          hasChevron={
            showsChevron && !(isPhone && status !== undefined && href)
          }
        />
      }
    />
  )
}
