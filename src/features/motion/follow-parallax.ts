/**
 * Parallax: `element` drifts against the mouse pointer, by `xPx`/`yPx` when
 * the pointer is at an edge of the viewport. Writes the transform straight to
 * the element, which eases with its own transition classes. Returns the
 * cleanup, which puts it back.
 */
export function followParallax(
  element: HTMLElement,
  { xPx, yPx }: { xPx: number; yPx: number },
): () => void {
  const drift = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') {
      return
    }
    const shareX = (event.clientX / window.innerWidth) * 2 - 1
    const shareY = (event.clientY / window.innerHeight) * 2 - 1
    element.style.transform = `translate(${String(shareX * xPx)}px, ${String(shareY * yPx)}px)`
  }
  window.addEventListener('pointermove', drift, { passive: true })
  return () => {
    window.removeEventListener('pointermove', drift)
    element.style.removeProperty('transform')
  }
}
