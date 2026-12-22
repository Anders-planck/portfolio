import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

import { FRONT_BLOCK_POSE } from '../../features/block/block-pose'
import { DEFAULT_MOTION_KNOBS } from '../../features/motion/motion-knobs'
import {
  type MotionSettings,
  MotionSettingsContext,
} from '../../features/motion/motion-provider'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import type { StageChapter } from './stage-chapter'

export { TEST_FACES } from '../../features/block/block.fixture'

function createChapter(id: string, eyebrow: string, title: string) {
  return {
    id,
    eyebrow,
    title,
    scrollShare: 20,
    blockPose: FRONT_BLOCK_POSE,
    content: <Text as="p">{`Testo di ${eyebrow}`}</Text>,
  }
}

export const TEST_CHAPTERS: StageChapter[] = [
  createChapter('inizio', 'Inizio', 'Titolo di apertura'),
  createChapter('mezzo', 'Mezzo', 'Titolo di mezzo'),
  createChapter('fine', 'Fine', 'Titolo di chiusura'),
]

/**
 * A reader with a mouse and motion allowed: smooth chapter scrolling. The
 * layout itself follows the media query (`stubScreenWidth`), as in CSS.
 */
export const ANIMATED_FINE_POINTER: MotionSettings = {
  mode: 'animated',
  pointer: 'fine',
  knobs: DEFAULT_MOTION_KNOBS,
}

/** Makes `(min-width: …)` queries match on a wide screen only. */
export function stubScreenWidth({ isWide }: { isWide: boolean }): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('min-width') && isWide,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  })
}

/** Renders `ui` at `path` for a reader with `motionSettings`. */
export function renderForReader(
  ui: ReactNode,
  motionSettings: MotionSettings,
  path = '/',
) {
  return renderAtPath(
    <MotionSettingsContext value={motionSettings}>{ui}</MotionSettingsContext>,
    path,
  )
}
