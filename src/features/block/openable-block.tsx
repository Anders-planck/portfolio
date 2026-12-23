import { Stack } from '@astryxdesign/core/Stack'
import { type ReactNode, type Ref, useLayoutEffect, useRef } from 'react'

import { type BlockLayers, LayerStack } from './layer-stack'

const LAYER_CLASSES =
  'absolute inset-0 items-center justify-center perspective-distant transition-opacity duration-(--duration-medium) ease-(--ease-move)'

/**
 * While the server's page lands on the layers, until the drive has the Block
 * (`arriving-layers`), they show in place of the faces.
 */
const ARRIVING_LAYERS_FACES = 'immersive:arriving-layers:opacity-0'
const ARRIVING_LAYERS_SHOWN = 'immersive:arriving-layers:opacity-100'

/**
 * A project page's Block and the layers it opens into, in the same box
 * (mockup ProgettoView): one fades out as the other fades in. The still
 * picture of the linear layout shows the Block alone: its layers stand in
 * the architecture chapter there. The drive opens the Block; before it, the
 * server's page shows the layers where it lands on them.
 */
export function OpenableBlock({
  layers,
  isOpen,
  driven,
  children,
}: {
  /** Without them the Block stands alone. */
  layers: BlockLayers | undefined
  isOpen: boolean
  driven:
    | {
        stackRef: Ref<HTMLElement>
        setLayerElement: (layerIndex: number) => Ref<HTMLElement>
      }
    | undefined
  /** The Block itself. */
  children: ReactNode
}) {
  // A still Block never opens: the drive is what opens it.
  const isShowingLayers = isOpen && driven !== undefined
  const facesRef = useRef<HTMLDivElement>(null)
  // `inert` drops the focus to the page body: the Block's group takes it first.
  useLayoutEffect(() => {
    const faces = facesRef.current
    if (isShowingLayers && faces?.contains(document.activeElement) === true) {
      faces
        .closest<HTMLElement>('[role="group"]')
        ?.focus({ preventScroll: true })
    }
  }, [isShowingLayers])
  if (layers === undefined) {
    return children
  }
  return (
    <Stack className="group relative h-96 w-88">
      <Stack
        ref={facesRef}
        {...(isShowingLayers && { inert: true })}
        className={`${LAYER_CLASSES} ${isShowingLayers ? 'opacity-0' : ARRIVING_LAYERS_FACES}`}
      >
        {children}
      </Stack>
      {/* Only the immersive layout opens the layers: elsewhere they are not
          laid out, nor found in the page. */}
      <Stack
        aria-hidden="true"
        className={`${LAYER_CLASSES} linear:hidden ${isShowingLayers ? '' : `pointer-events-none opacity-0 ${ARRIVING_LAYERS_SHOWN}`}`}
      >
        <LayerStack layers={layers} {...driven} />
      </Stack>
    </Stack>
  )
}
