import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

import { Ritratto, type RitrattoGesture } from '../../shared/ui/ritratto'

/** A state page's round actions (mockup NotFound). */
export const STATE_ACTION_CLASSES =
  'inline-flex min-h-12 items-center rounded-full px-6 py-3 no-underline transition-transform duration-(--duration-medium) ease-(--ease-move)'
export const STATE_RISE_CLASSES = 'motion-safe:animate-hero-rise'

/**
 * A page that stands for a state of the site (boards NotFound, Errore,
 * Vuota, Attesa): the words and actions on the left, the right half kept for
 * `aside`, and the portrait on the page's bottom edge, a little right of
 * the middle; on a phone it stands centred on the same edge, over the
 * bottom of `aside`, taking no height (board NotFoundMobile).
 */
export function StatePage({
  eyebrow,
  title,
  body,
  actions,
  aside,
  gesture,
  isStatus = false,
}: {
  eyebrow?: string
  title: string
  body?: string
  actions?: ReactNode
  aside?: ReactNode
  gesture: RitrattoGesture
  /** Its words are announced as they appear (board Attesa). */
  isStatus?: boolean
}) {
  return (
    <Stack className="relative grid w-full grid-cols-1 items-center gap-12 px-4 pt-12 lg:grid-cols-2 lg:px-frame lg:pt-11 lg:min-h-below-header lg:content-start lg:pb-12 lg:tall:content-center lg:tall:pb-32">
      <Stack gap={5} align="start" {...(isStatus && { role: 'status' })}>
        {eyebrow !== undefined && (
          <Text
            type="code"
            size="sm"
            color="secondary"
            className={STATE_RISE_CLASSES}
          >
            {eyebrow}
          </Text>
        )}
        <Heading
          level={1}
          type="display-2"
          className={`font-extrabold ${STATE_RISE_CLASSES} entrance-delay-90`}
        >
          {title}
        </Heading>
        {body !== undefined && (
          <Text
            as="p"
            size="lg"
            color="secondary"
            display="block"
            className={`max-w-md ${STATE_RISE_CLASSES} entrance-delay-180`}
          >
            {body}
          </Text>
        )}
        {actions !== undefined && (
          <Stack
            direction="horizontal"
            gap={3}
            className={`flex-wrap ${STATE_RISE_CLASSES} entrance-delay-180`}
          >
            {actions}
          </Stack>
        )}
      </Stack>
      {aside ?? (
        <Stack aria-hidden="true" className="h-96 lg:h-104">
          {null}
        </Stack>
      )}
      <Stack className="hidden lg:absolute lg:bottom-0 lg:left-[calc(50%+5rem)] lg:flex">
        <Ritratto gesture={gesture} heightRem={27} />
      </Stack>
      {/* An empty last row on a phone: the board's 3rem under `aside`. */}
      <Stack className="lg:hidden">
        <Stack
          align="center"
          className="pointer-events-none absolute inset-x-0 bottom-0"
        >
          <Ritratto gesture={gesture} heightRem={21} />
        </Stack>
      </Stack>
    </Stack>
  )
}
