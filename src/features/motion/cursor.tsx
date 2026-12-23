import { Center } from '@astryxdesign/core/Center'
import { Text } from '@astryxdesign/core/Text'
import { useEffect, useRef } from 'react'

import { followPointer } from './follow-pointer'
import { canFollowPointer, useMotionSettings } from './use-motion-settings'

/**
 * Cursor: a dot on the pointer and a ring that follows with inertia, larger
 * over links, with a label over a `data-cursor` element, and small while a
 * Block is dragged (mockup Home: 32, 56 over a link, 84 over the Block, 24
 * dragging, 92 over a slab; 88 over the Block of Percorso and a project
 * page). Theme coloured;
 * a surface-coloured outline keeps the ring visible on dark slabs. Only with
 * a fine pointer and without reduced motion.
 */
export function Cursor() {
  const motion = useMotionSettings()
  if (!canFollowPointer(motion) || !motion.knobs.isCursorEnabled) {
    return null
  }
  return <CursorShape ringInertia={motion.knobs.ringInertia} />
}

function CursorShape({ ringInertia }: { ringInertia: number }) {
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const ring = ringRef.current
    const dot = dotRef.current
    const label = labelRef.current
    if (ring === null || dot === null || label === null) {
      return undefined
    }
    // `data-custom-cursor` on <body> (styled by SiteDocument) hides the
    // system cursor only while the ring draws (resolution 8).
    return followPointer({ ring, dot, label, host: document.body }, ringInertia)
  }, [ringInertia])

  return (
    <>
      <Center
        ref={ringRef}
        aria-hidden="true"
        data-cursor-ring=""
        className="group data-label:cursor-pill pointer-events-none fixed top-0 left-0 z-50 size-(--site-cursor-ring) -translate-1/2 rounded-full border-cursor-ring border-accent opacity-0 outline-2 outline-surface transition-[width,height,background-color,opacity] duration-(--duration-fast) ease-(--ease-move) data-active:opacity-100 data-label:size-(--site-cursor-label) data-label:data-page:size-(--site-cursor-page) data-label:bg-accent data-wide:size-(--site-cursor-wide) data-link:size-(--site-cursor-link) in-has-data-dragging:size-6! in-has-data-dragging:px-[0px]! in-has-data-dragging:bg-accent!"
      >
        <Text
          ref={labelRef}
          type="label"
          className="hidden text-cursor-label font-bold text-on-accent group-data-label:inline in-has-data-dragging:hidden!"
        >
          {null}
        </Text>
      </Center>
      <Center
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-50 size-1.5 -translate-1/2 rounded-full bg-accent opacity-0 data-active:opacity-100 data-label:opacity-0"
      >
        {null}
      </Center>
    </>
  )
}
