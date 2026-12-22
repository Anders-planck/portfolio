import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { useMagnetic } from '../../features/motion/use-magnetic'
import { CHAPTER_FADE_CLASSES } from './chapter-entrance'

/** The large pill that leaves a closing chapter (mockups ProgettoView, Percorso). */
export function ChapterCall({
  href,
  label,
  cursorLabel,
  isWideOnPhones = false,
  isInRow = false,
}: {
  /** Across the screen under 1024px (mockup PercorsoMobile). */
  isWideOnPhones?: boolean
  href: string
  label: string
  /** What the cursor ring says over it. */
  cursorLabel: string
  /**
   * In a row that arrives as one (a project page's), which also pads it a
   * step less than a call standing alone.
   */
  isInRow?: boolean
}) {
  const magneticRef = useMagnetic<HTMLAnchorElement>()
  return (
    <Link
      ref={magneticRef}
      href={href}
      data-cursor={cursorLabel}
      color="inherit"
      className={`inline-flex min-h-14 w-fit items-center rounded-full bg-accent-bg px-8 ${isInRow ? 'py-3' : 'py-4'} text-on-accent no-underline transition-transform duration-(--duration-medium) ease-(--ease-move) focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-primary ${isWideOnPhones ? 'max-lg:w-full max-lg:justify-center max-lg:px-4 max-lg:py-3' : ''} ${isInRow ? '' : CHAPTER_FADE_CLASSES}`}
    >
      <Stack
        as="span"
        data-magnet-label=""
        className="inline-block transition-transform duration-(--duration-medium) ease-(--ease-move)"
      >
        <Text size="lg" weight="bold" color="inherit">
          {label}
        </Text>
      </Stack>
    </Link>
  )
}
