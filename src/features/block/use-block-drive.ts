import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'

import type { BlockArrangement } from './block-pose'
import type { BlockSettings } from './block-settings'
import { type BlockDrive, driveBlock } from './drive-block'
import type { PosedChapter } from './to-scene-frame'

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
  stageRef: RefObject<HTMLElement | null>,
) {
  const dragAreaRef = useRef<HTMLElement>(null)
  const blockRef = useRef<HTMLElement>(null)
  const faceElementsRef = useRef<(HTMLElement | null)[]>([])
  const capElementsRef = useRef<(HTMLElement | null)[]>([])
  const driveRef = useRef<BlockDrive>(undefined)
  const settingsRef = useRef(settings)
  const chaptersRef = useRef(scene?.chapters ?? [])
  const onChapterChangeRef = useRef(scene?.onChapterChange)
  const onProgressPercentRef = useRef(scene?.onProgressPercent)
  const [frontFaceIndex, setFrontFaceIndex] = useState(0)
  const [arrangement, setArrangement] = useState<BlockArrangement>('block')
  const readProgress = scene?.readProgress

  useEffect(() => {
    settingsRef.current = settings
    chaptersRef.current = scene?.chapters ?? []
    onChapterChangeRef.current = scene?.onChapterChange
    onProgressPercentRef.current = scene?.onProgressPercent
  }, [settings, scene])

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
      {
        dragArea,
        block,
        stage,
        readFaces: () => faceElementsRef.current,
        readCaps: () => capElementsRef.current,
      },
      {
        readProgress,
        readChapters: () => chaptersRef.current,
        readSettings: () => settingsRef.current,
        onFrontFaceChange: setFrontFaceIndex,
        onProgressPercent: (percent) => {
          onProgressPercentRef.current?.(percent)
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
  }, [readProgress, stageRef])

  const turnByFaces = useCallback((step: number) => {
    driveRef.current?.turnByFaces(step)
  }, [])
  const hoverSlab = useCallback((slabIndex: number | undefined) => {
    driveRef.current?.hoverSlab(slabIndex)
  }, [])
  const setFaceElement = useCallback(
    (slotIndex: number) => (element: HTMLElement | null) => {
      faceElementsRef.current[slotIndex] = element
    },
    [],
  )
  const setCapElement = useCallback(
    (capIndex: number) => (element: HTMLElement | null) => {
      capElementsRef.current[capIndex] = element
    },
    [],
  )

  return {
    dragAreaRef,
    blockRef,
    frontFaceIndex,
    arrangement,
    turnByFaces,
    hoverSlab,
    setFaceElement,
    setCapElement,
  }
}
