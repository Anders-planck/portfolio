import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { NoteRuns } from '../../entities/note/note-runs'
import type { NoteListEntry } from './to-note-list-entries'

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
}: {
  entry: NoteListEntry
  href: string
  date: string
  meta: string
  status: string
  cursorLabel: string
}) {
  return (
    <Stack
      as="li"
      className="grid grid-cols-1 items-baseline gap-6 border-b border-border px-3 py-6 transition-colors hover:bg-overlay-hover lg:grid-cols-[9rem_minmax(0,1fr)_7rem]"
    >
      <Text type="code" size="sm" color="secondary">
        {date}
      </Text>
      <Link
        href={href}
        color="inherit"
        data-cursor={cursorLabel}
        className="no-underline"
      >
        <Stack gap={1}>
          <Text size="xl" weight="bold" className="leading-tight">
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
