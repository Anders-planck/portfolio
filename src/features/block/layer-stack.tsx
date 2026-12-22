import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { Ref } from 'react'

import { toLayerTransform } from './to-layer-stack-frame'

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

/** A layer as a thin slab: its top, its left side and its labelled front. */
function LayerSlab({ layer }: { layer: BlockLayer }) {
  return (
    <>
      <Stack className="absolute -top-21 left-0 size-54 rotate-x-90 transform-3d">
        <Stack
          className={`size-full translate-z-6 ${SIDE_CLASSES} ${layer.colorClasses}`}
        >
          {null}
        </Stack>
      </Stack>
      <Stack className="absolute inset-0 -rotate-y-90 transform-3d">
        <Stack
          className={`size-full translate-z-27 brightness-93 ${SIDE_CLASSES} ${layer.colorClasses}`}
        >
          {null}
        </Stack>
      </Stack>
      <Stack
        direction="horizontal"
        align="center"
        gap={3}
        className={`absolute inset-0 translate-z-27 px-3 ${SIDE_CLASSES} ${layer.colorClasses}`}
      >
        <Text type="code" size="sm" color="inherit">
          {layer.number}
        </Text>
        <Text weight="bold" color="inherit" className="leading-layer">
          {layer.title}
        </Text>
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
}: {
  layers: BlockLayers
  stackRef?: Ref<HTMLElement>
  setLayerElement?: (layerIndex: number) => Ref<HTMLElement>
}) {
  return (
    <Stack
      // A new stack when the drive takes over or leaves: nothing it wrote stays.
      key={stackRef === undefined ? 'still' : 'driven'}
      {...(stackRef !== undefined && { ref: stackRef })}
      className="relative h-12 w-54 -rotate-x-24 rotate-y-32 transition-transform duration-(--duration-medium-max) ease-(--ease-move) transform-3d group-has-data-dragging:transition-none"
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
          className="absolute inset-0 transition-face transform-3d"
          {...(setLayerElement === undefined && {
            style: {
              transform: toLayerTransform({
                layerIndex,
                layerCount: layers.items.length,
                openShare: 1,
                isHovered: false,
              }),
            },
          })}
        >
          <LayerSlab layer={layer} />
        </Stack>
      ))}
    </Stack>
  )
}
