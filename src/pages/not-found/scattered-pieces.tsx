import { Stack } from '@astryxdesign/core/Stack'

/** The Block's parts lying about (mockup NotFound): each drifts in its own time. */
const PIECES = [
  'left-3/50 top-17/50 h-52 -rotate-18 box-content border border-border bg-surface',
  'left-3/10 top-3/25 h-52 rotate-9 bg-blue-subtle entrance-delay-400',
  'left-27/50 top-2/5 h-52 -rotate-6 bg-accent-bg entrance-delay-800',
  'left-18/25 top-3/50 h-52 rotate-22 bg-orange-subtle entrance-delay-1200',
  'left-2/5 top-37/50 h-20 rotate-4 bg-gray-subtle entrance-delay-600',
] as const

export function ScatteredPieces() {
  return (
    <Stack aria-hidden="true" className="relative h-104">
      {PIECES.map((piece) => (
        <Stack
          key={piece}
          className={`absolute w-32 rounded-md transition-transform duration-(--duration-medium-max) ease-(--ease-move) motion-safe:animate-drift motion-safe:hover:-translate-y-3 motion-safe:hover:rotate-0 ${piece}`}
        >
          {null}
        </Stack>
      ))}
    </Stack>
  )
}
