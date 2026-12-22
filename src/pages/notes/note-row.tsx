import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { NoteRuns } from '../../entities/note/note-runs'
import { useMotionSettings } from '../../features/motion/use-motion-settings'
import type { NoteListEntry } from './to-note-list-entries'

/**
 * The rows come in one after another, the eighth and on together (mockup), as
 * the page opens: `useStagger` waits for a block that scrolls into view.
 */
const ENTRANCE_DELAYS = [
  'entrance-step-0',
  'entrance-step-1',
  'entrance-step-2',
  'entrance-step-3',
  'entrance-step-4',
  'entrance-step-5',
  'entrance-step-6',
  'entrance-step-7',
]

/**
 * One published note as a ruled row (mockup Note): its date, its title and
 * summary as the link, then its state, topic and reading time.
 */
export function NoteRow({
  entry,
  href,
  date,
  meta,
  status,
  cursorLabel,
  entranceIndex,
}: {
  entry: NoteListEntry
  href: string
  date: string
  meta: string
  status: string
  cursorLabel: string
  /** Its place in the list: when it comes in. */
  entranceIndex: number
}) {
  const { isStaggerOn } = useMotionSettings().knobs
  const delay = ENTRANCE_DELAYS[entranceIndex] ?? ENTRANCE_DELAYS.at(-1)
  const entranceClasses = isStaggerOn
    ? `motion-safe:animate-stagger ${delay ?? ''}`
    : ''
  return (
    <Stack
      as="li"
      className={`grid grid-cols-1 items-baseline gap-6 border-b border-border px-3 py-6 transition-colors hover:bg-overlay-hover lg:grid-cols-[9rem_minmax(0,1fr)_7rem] ${entranceClasses}`}
    >
      <Text type="code" size="sm" color="secondary">
        {date}
      </Text>
      <Link
        href={href}
        color="inherit"
        data-cursor={cursorLabel}
        className="no-underline hover:text-secondary"
      >
        <Stack gap={1}>
          <Text size="xl" weight="bold" className="leading-row-title">
            <NoteRuns runs={entry.title} />
          </Text>
          <Text color="secondary">
            <NoteRuns runs={entry.summary} />
          </Text>
        </Stack>
      </Link>
      <Stack gap={1} className="items-start lg:items-end">
        <Stack direction="horizontal" align="center" gap={1}>
          <Stack aria-hidden="true" className="size-2 rounded-full bg-success">
            {null}
          </Stack>
          <Text size="sm">{status}</Text>
        </Stack>
        <Text size="sm" color="secondary">
          {meta}
        </Text>
      </Stack>
    </Stack>
  )
}
