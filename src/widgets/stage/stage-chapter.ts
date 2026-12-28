import type { ReactNode } from 'react'

import type { BlockFaces } from '../../features/block/block-face'
import type { BlockPose } from '../../features/block/block-pose'

/** How large a chapter's heading is: the mockup's 5xl, 4xl and 3xl. */
export type StageHeadingSize = 'large' | 'medium' | 'small'

/**
 * One Chapter of an immersive page, as the page gives it to the Stage. The
 * page's chapters and chapter content (Convex, tickets 08–10) map to this.
 */
export interface StageChapter {
  /** The anchor: `#id` links to the chapter. Unique on the page. */
  id: string
  /** The name in the eyebrow. */
  eyebrow: string
  /** The whole eyebrow line, for a page that words it itself. */
  eyebrowText?: string
  /** What stands between the eyebrow and the heading (a step's year). */
  kicker?: ReactNode
  /** Its text drifts against the pointer while active (the opening). */
  hasParallax?: boolean
  /** The short name in the chapter index and navigation; the eyebrow when missing. */
  indexLabel?: string
  /**
   * The chapter heading (`h1` for the opening, `h2` after it). A line break
   * (`\n`) starts a new line, each of which rises in on its own.
   */
  title: string
  headingSize?: StageHeadingSize
  /** The pacing weight the owner sets; an average one scrolls one viewport. */
  scrollShare: number
  blockPose: BlockPose
  /** The faces while this chapter is read, when they are not the Stage's. */
  faces?: BlockFaces
  /** Sets the heading's measure where a page's mockup has its own. */
  headingClassName?: string
  /** The words under the chapter navigation, when not the Stage's own. */
  hint?: string
  /** What stands above the heading instead of the eyebrow (the opening's status). */
  preface?: ReactNode
  /** Everything under the heading. */
  content: ReactNode
  /** The chapter's spacing under 1024px (mobile boards). */
  phoneClassName?: string
  /** The chapter's spacing in the linear layout from 1024px (board HomeLineare). */
  linearClassName?: string
  /** The heading under 1024px (mobile boards). */
  phoneHeadingClassName?: string
}

/** A chapter heading on phones (mobile boards). */
export const PHONE_HEADING_CLASSES =
  'max-lg:leading-section-title max-lg:tracking-section-title'
