import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import {
  PROJECT_COLOR_CLASSES,
  type ProjectColorToken,
} from '../../entities/project/project-color'

/**
 * A Slab (GLOSSARY, "lastra"): one project as a card in CSS 3D (ADR 0007),
 * a link to the project. It wears the project's colour, turns a little
 * away at rest and faces the reader on hover or focus; with reduced motion
 * it does not move (resolution 9).
 */
export function Slab({
  href,
  ordinal,
  title,
  line,
  colorToken,
}: {
  href: string
  /** The slab's place in its gallery, e.g. "01": a bare ordinal. */
  ordinal: string
  title: string
  line: string
  colorToken: ProjectColorToken
}) {
  return (
    <Link
      href={href}
      display="block"
      color="inherit"
      className={`block h-full rounded-inner border border-border p-4 no-underline ${PROJECT_COLOR_CLASSES[colorToken]} transform-3d motion-safe:-rotate-y-6 motion-safe:transition-transform motion-safe:duration-(--duration-medium) motion-safe:ease-(--ease-move) motion-safe:hover:rotate-y-0 motion-safe:focus-visible:rotate-y-0 focus-visible:outline-2 focus-visible:outline-primary`}
    >
      <Stack gap={2}>
        <Text type="code" color="inherit">
          {ordinal}
        </Text>
        <Text weight="bold" color="inherit">
          {title}
        </Text>
        <Text type="supporting" color="inherit">
          {line}
        </Text>
      </Stack>
    </Link>
  )
}
