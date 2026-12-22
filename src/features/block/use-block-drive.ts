import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'

import type { BlockArrangement } from './block-pose'
import type { BlockSettings } from './block-settings'
import { type BlockDrive, driveBlock } from './drive-block'
import type { BlockLayers } from './layer-stack'
import type { PosedChapter } from './to-scene-frame'
import { useBlockElements } from './use-block-elements'

/** What drives a Block: the scroll, the chapters' poses and the scene's settings. */
export interface BlockScene {
  /** How far through the Stage the scroll is (0–1); keeps its identity. */
  readProgress: () => number
  chapters: readonly PosedChapter[]
  /** Called when the scroll enters another chapter. */
  onChapterChange: (chapterIndex: number) => void
  /** Called when the scroll progress rounds to another whole percent. */
  onProgressPercent?: (percent: number) => void
}

/**
 * Connects a Block's elements to `driveBlock` while a `scene` is given;
 * without one the Block stands still. `readProgress` must keep its identity
 * (a `useCallback`): a new one restarts the drive. `chapters` and `settings`
 * may change at any render (a publish reaches the open page): the drive
 * reads the latest without restarting. React state changes only when
 * another face comes to the front.
 */
export function useBlockDrive(
  scene: BlockScene | undefined,
  settings: BlockSettings,
  {
    stageRef,
    layers,
  }: {
    stageRef: RefObject<HTMLElement | null>
    layers: BlockLayers | undefined
  },
) {
  const activeLayerIndex = layers?.activeIndex
  const {
    dragAreaRef,
    blockRef,
    stackRef,
    readers,
    setFaceElement,
    setCapElement,
    setLayerElement,
  } = useBlockElements()
  const driveRef = useRef<BlockDrive>(undefined)
  const settingsRef = useRef(settings)
  const chaptersRef = useRef(scene?.chapters ?? [])
  const onChapterChangeRef = useRef(scene?.onChapterChange)
  const onProgressPercentRef = useRef(scene?.onProgressPercent)
  const onPointRef = useRef(layers?.onPoint)
  const [frontFaceIndex, setFrontFaceIndex] = useState(0)
  const [arrangement, setArrangement] = useState<BlockArrangement>('block')
  const readProgress = scene?.readProgress

  useEffect(() => {
    settingsRef.current = settings
    chaptersRef.current = scene?.chapters ?? []
    onChapterChangeRef.current = scene?.onChapterChange
    onProgressPercentRef.current = scene?.onProgressPercent
    onPointRef.current = layers?.onPoint
  }, [settings, scene, layers])

  useEffect(() => {
    const dragArea = dragAreaRef.current
    const block = blockRef.current
    const stage = stageRef.current
    if (
      dragArea === null ||
      block === null ||
      stage === null ||
      readProgress === undefined
    ) {
      return undefined
    }
    const drive = driveBlock(
      { dragArea, block, stage, ...readers },
      {
        readProgress,
        readChapters: () => chaptersRef.current,
        readSettings: () => settingsRef.current,
        onFrontFaceChange: setFrontFaceIndex,
        onProgressPercent: (percent) => {
          onProgressPercentRef.current?.(percent)
        },
        onLayerRest: () => {
          onPointRef.current?.(undefined)
        },
        onChapterChange: (chapterIndex) => {
          setArrangement(
            chaptersRef.current[chapterIndex]?.blockPose.arrangement ?? 'block',
          )
          onChapterChangeRef.current?.(chapterIndex)
        },
      },
    )
    driveRef.current = drive
    return () => {
      drive.stop()
      driveRef.current = undefined
    }
  }, [readProgress, stageRef, dragAreaRef, blockRef, readers])

  const turnByFaces = useCallback((step: number) => {
    driveRef.current?.turnByFaces(step)
  }, [])
  const hoverSlab = useCallback((slabIndex: number | undefined) => {
    driveRef.current?.hoverSlab(slabIndex)
  }, [])
  // The layer pointed at in the list beside the Block, or on the Block.
  useEffect(() => {
    driveRef.current?.hoverLayer(activeLayerIndex)
  }, [activeLayerIndex])

  return {
    dragAreaRef,
    blockRef,
    frontFaceIndex,
    arrangement,
    turnByFaces,
    hoverSlab,
    stackRef,
    setLayerElement,
    setFaceElement,
    setCapElement,
  }
}
