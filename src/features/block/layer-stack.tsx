import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { Ref } from 'react'

/** One layer of an opened Block: an item of a project's architecture. */
export interface BlockLayer {
  key: string
  number: string
  title: string
  /** Background and text of the layer, from the theme's tokens. */
  colorClasses: string
}

/** What opens a Block into layers, and which one is pointed at. */
export interface BlockLayers {
  items: readonly BlockLayer[]
  activeIndex: number | undefined
  onPoint: (layerIndex: number | undefined) => void
}

const SIDE_CLASSES = 'rounded border border-border-strong'

/** The stack's sizes: a project page's, and the phone's (ProgettoMobile). */
const SIZES = {
  full: {
    stack: 'h-12 w-54',
    top: '-top-21 size-54',
    topDepth: 'translate-z-6',
    depth: 'translate-z-27',
  },
  compact: {
    stack: 'h-11 w-46',
    top: '-top-17.5 size-46',
    topDepth: 'translate-z-5.5',
    depth: 'translate-z-23',
  },
}
/** A layer's place and the stack's height, for a still stack's CSS. */
const INDEX_CLASSES = [
  'layer-index-0',
  'layer-index-1',
  'layer-index-2',
  'layer-index-3',
  'layer-index-4',
  'layer-index-5',
  'layer-index-6',
  'layer-index-7',
]
const COUNT_CLASSES = [
  'layer-count-0',
  'layer-count-1',
  'layer-count-2',
  'layer-count-3',
  'layer-count-4',
  'layer-count-5',
  'layer-count-6',
  'layer-count-7',
  'layer-count-8',
]

/**
 * Where a layer stands: a still one apart, a driven one where the drive puts
 * it. Until the drive has the Block, the server's page landing on the layers
 * shows them as the drive opens them at the chapter's start (`layer-closed`).
 */
function toPlaceClasses(
  layerIndex: number,
  { isCompact, isDriven }: { isCompact: boolean; isDriven: boolean },
): string {
  const still = isCompact ? 'layer-still-compact' : 'layer-still-full'
  return `${INDEX_CLASSES[layerIndex] ?? ''} ${isDriven ? '' : still} immersive:arriving-layers:layer-closed`
}

/**
 * A layer as a thin slab: its top, its left side and its front, labelled; a
 * phone's has room for the number alone.
 */
function LayerSlab({
  layer,
  isCompact,
}: {
  layer: BlockLayer
  isCompact: boolean
}) {
  const size = isCompact ? SIZES.compact : SIZES.full
  return (
    <>
      <Stack className={`absolute left-0 rotate-x-90 transform-3d ${size.top}`}>
        <Stack
          className={`size-full ${size.topDepth} ${SIDE_CLASSES} ${layer.colorClasses}`}
        >
          {null}
        </Stack>
      </Stack>
      <Stack className="absolute inset-0 -rotate-y-90 transform-3d">
        <Stack
          className={`size-full ${size.depth} brightness-93 ${SIDE_CLASSES} ${layer.colorClasses}`}
        >
          {null}
        </Stack>
      </Stack>
      <Stack
        direction="horizontal"
        align="center"
        gap={3}
        className={`absolute inset-0 px-3 ${size.depth} ${SIDE_CLASSES} ${layer.colorClasses}`}
      >
        <Text
          type="code"
          {...(isCompact ? { weight: 'bold' } : { size: 'sm' })}
          color="inherit"
        >
          {layer.number}
        </Text>
        {!isCompact && (
          <Text weight="bold" color="inherit" className="leading-layer">
            {layer.title}
          </Text>
        )}
      </Stack>
    </>
  )
}

/**
 * The layers of an opened Block in CSS 3D (ADR 0007), one per architecture
 * item: a picture of the list beside it, hidden from assistive technology. A
 * driven stack (`stackRef`, `setLayerElement`) is turned and opened by the
 * drive; a still one stands at rest with its layers apart.
 */
export function LayerStack({
  layers,
  stackRef,
  setLayerElement,
  isCompact = false,
}: {
  isCompact?: boolean
  layers: BlockLayers
  stackRef?: Ref<HTMLElement>
  setLayerElement?: (layerIndex: number) => Ref<HTMLElement>
}) {
  return (
    <Stack
      // A new stack when the drive takes over or leaves: nothing it wrote stays.
      key={stackRef === undefined ? 'still' : 'driven'}
      {...(stackRef !== undefined && { ref: stackRef })}
      className={`relative -rotate-x-24 rotate-y-32 transition-transform duration-(--duration-medium-max) ease-(--ease-move) transform-3d group-has-data-dragging:transition-none ${COUNT_CLASSES[layers.items.length] ?? ''} ${(isCompact ? SIZES.compact : SIZES.full).stack}`}
    >
      {layers.items.map((layer, layerIndex) => (
        <Stack
          key={layer.key}
          data-testid="block-layer"
          {...(setLayerElement !== undefined && {
            ref: setLayerElement(layerIndex),
          })}
          onMouseEnter={() => {
            layers.onPoint(layerIndex)
          }}
          onMouseLeave={() => {
            layers.onPoint(undefined)
          }}
          className={`absolute inset-0 transition-face transform-3d ${toPlaceClasses(layerIndex, { isCompact, isDriven: setLayerElement !== undefined })}`}
        >
          <LayerSlab layer={layer} isCompact={isCompact} />
        </Stack>
      ))}
    </Stack>
  )
}
