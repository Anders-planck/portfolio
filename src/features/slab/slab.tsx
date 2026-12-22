import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useId } from 'react'

import {
  PROJECT_COLOR_CLASSES,
  type ProjectColorToken,
} from '../../entities/project/project-color'

/** What the Lavori gallery adds to a slab: its kind, year and proof. */
export interface SlabDetails {
  kindLabel: string
  year: string
  proof: string
}

/** Away from the gallery a slab is turned a little, and faces on hover. */
const REST_CLASSES =
  'max-lg:min-h-40 max-lg:p-6 rounded-xs p-4 transform-3d lg:motion-safe:rotate-x-(--site-card-tilt-pitch) lg:motion-safe:-rotate-y-(--site-card-tilt-yaw) lg:motion-safe:transition-transform lg:motion-safe:duration-(--duration-medium) lg:motion-safe:ease-(--ease-move) lg:motion-safe:hover:rotate-x-0 lg:motion-safe:hover:rotate-y-0 lg:motion-safe:focus-visible:rotate-x-0 lg:motion-safe:focus-visible:rotate-y-0'

/**
 * A slab at rest. Under 1024px (mockup HomeMobile) the year joins the ordinal
 * and the line sits over the title.
 */
function RestSlab({
  ordinal,
  title,
  line,
  year,
}: {
  ordinal: string
  title: string
  line: string
  year: number | undefined
}) {
  return (
    <Stack
      gap={2}
      className="max-lg:min-h-27.5 max-lg:justify-between max-lg:gap-6"
    >
      <Stack direction="horizontal" justify="between">
        <Text
          type="code"
          color="inherit"
          className="max-lg:text-sm max-lg:leading-normal"
        >
          {ordinal}
        </Text>
        {year !== undefined && (
          <Text type="code" size="sm" color="inherit" className="lg:hidden">
            {year}
          </Text>
        )}
      </Stack>
      <Stack gap={2} className="max-lg:flex-col-reverse max-lg:gap-1">
        <Text
          weight="bold"
          color="inherit"
          className="max-lg:text-xl max-lg:leading-slab-title"
        >
          {title}
        </Text>
        <Text
          type="supporting"
          color="inherit"
          className="max-lg:font-semibold"
        >
          {line}
        </Text>
      </Stack>
    </Stack>
  )
}

/**
 * A Slab (GLOSSARY, "lastra"): one project as a card in CSS 3D (ADR 0007),
 * a link to the project. It wears the project's colour, turns a little
 * away at rest and faces the reader on hover or focus; with reduced motion
 * it does not move (resolution 9).
 *
 * With `details` (Lavori) the line and proof also go in a visually hidden
 * description of the link, so every slab has them for a screen reader; the
 * visible ones are hidden from it. A parent that marks itself `group` with
 * `data-centred="false"` dims the visible details while the slab is not at
 * the middle of the immersive gallery (resolution 5).
 */
export function Slab({
  href,
  ordinal,
  title,
  line,
  colorToken,
  details,
  cursorLabel,
  year,
}: {
  /** Home's slabs on phones: the year beside the ordinal (mockup HomeMobile). */
  year?: number
  href: string
  /** The slab's place in its gallery, e.g. "01": a bare ordinal. */
  ordinal: string
  title: string
  line: string
  colorToken: ProjectColorToken
  details?: SlabDetails
  cursorLabel?: string
}) {
  const descriptionId = useId()
  return (
    <Link
      href={href}
      display="block"
      color="inherit"
      aria-describedby={details === undefined ? undefined : descriptionId}
      data-cursor={cursorLabel}
      // A slab takes the wider ring (mockup Lavori).
      data-cursor-wide={cursorLabel === undefined ? undefined : ''}
      className={`block h-full border border-border no-underline ${PROJECT_COLOR_CLASSES[colorToken]} ${details === undefined ? REST_CLASSES : 'relative rounded-lg'} focus-visible:outline-2 focus-visible:outline-primary`}
    >
      {details === undefined ? (
        <RestSlab ordinal={ordinal} title={title} line={line} year={year} />
      ) : (
        <Stack
          gap={6}
          justify="between"
          // 13rem with the card's border (mobile board Lavori).
          className="min-h-51.5 p-6 immersive:absolute immersive:inset-6 immersive:min-h-0 immersive:p-0"
        >
          <Stack direction="horizontal" justify="between">
            <Text type="code" size="sm" color="inherit">
              {ordinal}
            </Text>
            <Text type="code" size="sm" color="inherit">
              {details.year}
            </Text>
          </Stack>
          <Stack gap={2}>
            <Text size="sm" weight="bold" color="inherit">
              {details.kindLabel}
            </Text>
            <Text
              size="xl"
              weight="bold"
              color="inherit"
              className="leading-slab-title"
            >
              {title}
            </Text>
            <Stack
              gap={2}
              aria-hidden="true"
              className="transition-opacity group-data-[centred=false]:immersive:opacity-0"
            >
              <Text size="sm" color="inherit">
                {line}
              </Text>
              <Text type="code" size="sm" color="inherit">
                {details.proof}
              </Text>
            </Stack>
          </Stack>
          <Text id={descriptionId} className="sr-only">
            {`${line}. ${details.proof}`}
          </Text>
        </Stack>
      )}
    </Link>
  )
}
