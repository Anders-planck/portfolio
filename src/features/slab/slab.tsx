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
}: {
  href: string
  /** The slab's place in its gallery, e.g. "01": a bare ordinal. */
  ordinal: string
  title: string
  line: string
  colorToken: ProjectColorToken
  details?: SlabDetails
  /** What the cursor ring says over the slab; no label if not given. */
  cursorLabel?: string
}) {
  const descriptionId = useId()
  return (
    <Link
      href={href}
      display="block"
      color="inherit"
      data-cursor={cursorLabel}
      aria-describedby={details === undefined ? undefined : descriptionId}
      className={`block h-full rounded-inner border border-border p-4 no-underline ${PROJECT_COLOR_CLASSES[colorToken]} transform-3d motion-safe:rotate-x-(--site-card-tilt-pitch) motion-safe:-rotate-y-(--site-card-tilt-yaw) motion-safe:transition-transform motion-safe:duration-(--duration-medium) motion-safe:ease-(--ease-move) motion-safe:hover:rotate-x-0 motion-safe:hover:rotate-y-0 motion-safe:focus-visible:rotate-x-0 motion-safe:focus-visible:rotate-y-0 focus-visible:outline-2 focus-visible:outline-primary`}
    >
      <Stack gap={2}>
        <Stack direction="horizontal" justify="between">
          <Text type="code" color="inherit">
            {ordinal}
          </Text>
          {details !== undefined && (
            <Text type="code" color="inherit">
              {details.year}
            </Text>
          )}
        </Stack>
        {details !== undefined && (
          <Text type="label" color="inherit">
            {details.kindLabel}
          </Text>
        )}
        <Text weight="bold" color="inherit">
          {title}
        </Text>
        <Stack
          gap={2}
          aria-hidden={details === undefined ? undefined : true}
          className="transition-opacity group-data-[centred=false]:immersive:opacity-0"
        >
          <Text type="supporting" color="inherit">
            {line}
          </Text>
          {details !== undefined && (
            <Text type="code" color="inherit">
              {details.proof}
            </Text>
          )}
        </Stack>
        {details !== undefined && (
          <Text id={descriptionId} className="sr-only">
            {`${line}. ${details.proof}`}
          </Text>
        )}
      </Stack>
    </Link>
  )
}
