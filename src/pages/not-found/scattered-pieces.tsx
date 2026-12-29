import { Stack } from '@astryxdesign/core/Stack'

/** The Block's parts lying about (board NotFound): each drifts in its own time. */
const PIECES = [
  'left-0 top-2/25 h-32 w-20 lg:-left-1/50 lg:top-3/50 lg:h-52 lg:w-32 -rotate-18 bg-surface',
  'left-19/25 top-0 h-32 w-20 rotate-18 lg:left-9/25 lg:-top-2/25 lg:h-52 lg:w-32 lg:rotate-12 bg-orange-subtle entrance-delay-400',
  'left-4/5 top-13/25 h-32 w-20 lg:left-39/50 lg:top-17/50 lg:h-52 lg:w-32 -rotate-8 bg-accent-bg entrance-delay-800',
  'hidden lg:flex -left-1/25 top-22/25 h-20 w-32 rotate-4 bg-gray-subtle entrance-delay-600',
] as const

export function ScatteredPieces() {
  return (
    <Stack aria-hidden="true" className="relative h-96 lg:h-104">
      {PIECES.map((piece) => (
        <Stack
          key={piece}
          className={`absolute rounded-md transition-transform duration-(--duration-medium-max) ease-(--ease-move) motion-safe:animate-drift motion-safe:hover:-translate-y-3 motion-safe:hover:rotate-0 ${piece}`}
        >
          {null}
        </Stack>
      ))}
    </Stack>
  )
}
