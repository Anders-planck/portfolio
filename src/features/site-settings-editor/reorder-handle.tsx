import { useAnnounce } from '@astryxdesign/core/hooks'
import { Text } from '@astryxdesign/core/Text'
import type { KeyboardEvent } from 'react'

/** The arrows that move a row, and by how many places. */
const STEPS: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 }

/**
 * The mockup's ⋮⋮ handle: the mouse drags it, the keyboard moves the row
 * with the arrows (resolution 18), and each move is said aloud.
 */
export function ReorderHandle({
  label,
  index,
  total,
  movedMessage,
  onMove,
  onDragStart,
}: {
  label: string
  index: number
  total: number
  movedMessage: (position: number) => string
  onMove: (to: number) => void
  onDragStart: () => void
}) {
  const announce = useAnnounce()
  const move = (event: KeyboardEvent) => {
    const to = index + (STEPS[event.key] ?? 0)
    if (to === index) {
      return
    }
    event.preventDefault()
    if (to >= 0 && to < total) {
      onMove(to)
      announce(movedMessage(to + 1), 'polite')
    }
  }
  return (
    <Text
      role="button"
      tabIndex={0}
      draggable
      aria-label={label}
      className="inline-flex size-6 cursor-grab items-center justify-center pointer-coarse:size-11 text-(--cms-faint-color) focus-visible:outline-2 focus-visible:outline-accent"
      onKeyDown={move}
      onDragStart={onDragStart}
    >
      {/* The boards' two bars. */}
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        strokeLinecap="round"
        className="size-4 fill-none stroke-current stroke-[1.8]"
      >
        <path d="M5 9h14M5 15h14" />
      </svg>
    </Text>
  )
}
