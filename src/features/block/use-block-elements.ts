import { useCallback, useRef, useState } from 'react'

/** A ref per slot of a list of parts, kept in `elements`. */
function useElementSlots() {
  const elementsRef = useRef<(HTMLElement | null)[]>([])
  const setElement = useCallback(
    (slotIndex: number) => (element: HTMLElement | null) => {
      elementsRef.current[slotIndex] = element
    },
    [],
  )
  return [elementsRef, setElement] as const
}

/** The elements the drive writes each frame to, and the refs that fill them. */
export function useBlockElements() {
  const dragAreaRef = useRef<HTMLElement>(null)
  const blockRef = useRef<HTMLElement>(null)
  const stackRef = useRef<HTMLElement>(null)
  const [faceElementsRef, setFaceElement] = useElementSlots()
  const [capElementsRef, setCapElement] = useElementSlots()
  const [layerElementsRef, setLayerElement] = useElementSlots()
  // Read lazily by the drive, after the elements are there; never changes.
  const [readers] = useState(() => ({
    readFaces: () => faceElementsRef.current,
    readCaps: () => capElementsRef.current,
    readStack: () => stackRef.current,
    readLayers: () => layerElementsRef.current,
  }))
  return {
    dragAreaRef,
    blockRef,
    stackRef,
    readers,
    setFaceElement,
    setCapElement,
    setLayerElement,
  }
}
