import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useId } from 'react'

import { toChapterNumber } from '../../entities/chapter/to-chapter-number'
import { markOnEntry } from '../../features/motion/mark-on-entry'
import { useMotionSettings } from '../../features/motion/use-motion-settings'
import { useParallax } from '../../features/motion/use-parallax'
import { useMessages } from '../../shared/i18n/use-messages'
import { FADE_CLASSES } from './chapter-entrance'
import type { StageChapter, StageHeadingSize } from './stage-chapter'

const HEADING_TYPES = {
  large: 'display-1',
  medium: 'display-2',
  small: 'display-3',
} as const satisfies Record<StageHeadingSize, string>

/** Each heading line waits the published line delay after the one above. */
const LINE_DELAY_CLASSES = ['', 'entrance-line-1', 'entrance-line-2'] as const

function HeadingLines({
  title,
  delayedLines,
}: {
  title: string
  /** Lines that rise before the first one (a step's year). */
  delayedLines: number
}) {
  const { isTitleLinesOn } = useMotionSettings().knobs
  const riseClass = isTitleLinesOn
    ? 'immersive:group-data-[active=true]:animate-rise max-lg:motion-safe:animate-rise'
    : ''
  return title.split('\n').map((line, lineIndex) => (
    <Stack key={line} as="span" className="line-clip">
      <Stack
        as="span"
        className={`block ${riseClass} ${LINE_DELAY_CLASSES[Math.min(lineIndex + delayedLines, LINE_DELAY_CLASSES.length - 1)] ?? ''}`}
      >
        {line}
      </Stack>
    </Stack>
  ))
}

/**
 * `arrival-script.tsx` adds `data-here` to a section before React hydrates it.
 * This covers the section's own attributes only, not what is inside it. Spread,
 * as `Stack` passes it on but does not type it.
 */
const MARKED_BEFORE_HYDRATION = { suppressHydrationWarning: true }

function toClassName(...names: (string | undefined)[]): string {
  return names.filter(Boolean).join(' ')
}

function toHeadingGapClass(chapter: StageChapter, isPage: boolean): string {
  if (chapter.kicker !== undefined) {
    return 'mt-2'
  }
  if (chapter.preface === undefined) {
    return 'mt-3'
  }
  return isPage ? 'mt-4' : 'mt-5'
}

function toEyebrowClasses(hasCentredColumn: boolean): string {
  return hasCentredColumn
    ? 'block'
    : 'immersive:relative immersive:top-px immersive:leading-6'
}

/** Where a chapter's text stands in the immersive layout. */
function toColumnClasses(isPage: boolean, hasCentredColumn: boolean): string {
  if (hasCentredColumn) {
    // On a short window it shrinks from its top-left corner, so its longest
    // text (LECO's opening) stays clear of the foot.
    return 'immersive:top-lowered-32 immersive:flex immersive:w-140 immersive:tight-stage:top-lowered-30 immersive:tight-stage:w-108 immersive:justify-center-safe immersive:h-column immersive:very-short:origin-top-left immersive:very-short:scale-94'
  }
  return isPage
    ? 'immersive:top-lowered-32 immersive:w-128'
    : // The gallery's copy goes up on a short window, clear of the slabs.
      'immersive:top-lowered-34 immersive:w-124 immersive:short:group-[[data-arrival~=gallery]]:-mt-12'
}

/**
 * One chapter as a real section: its anchor, its eyebrow ("01 / Name",
 * the number the chapter navigation shows too; the opening has its
 * `preface` instead), its heading and content. In the immersive layout
 * (CSS, `immersive:`) its text pins to the viewport at the mockup's place
 * for as long as the section is long (`lengthInViewports`), over the
 * Stage's scene; the text plays its entrance while `isActive`. In the
 * linear layout the text just flows.
 */
export function ChapterSection({
  chapter,
  chapterIndex,
  lengthInViewports,
  isActive,
  isPage = false,
  hasCentredColumn = false,
  arrival,
}: {
  /** What the scene brings here (`stage-arrival.ts`). */
  arrival?: string
  /** Percorso and a project page: their mockups' column and spacing. */
  isPage?: boolean
  /** A project page's column: wider, centred between its top and foot. */
  hasCentredColumn?: boolean
  chapter: StageChapter
  chapterIndex: number
  lengthInViewports: number
  isActive: boolean
}) {
  const { immersive } = useMessages()
  const headingId = useId()
  const textRef = useParallax<HTMLDivElement>(
    isActive && chapter.hasParallax === true,
  )
  const hasPreface = chapter.preface !== undefined
  return (
    <Stack
      as="section"
      id={chapter.id}
      aria-labelledby={headingId}
      data-active={isActive}
      data-arrival={arrival}
      {...MARKED_BEFORE_HYDRATION}
      ref={markOnEntry}
      className={toClassName(
        'group scroll-mt-header immersive:relative immersive:scroll-mt-0',
        chapter.phoneClassName,
        chapter.linearClassName,
      )}
    >
      <Stack className="immersive:sticky immersive:top-0 immersive:h-0">
        <Stack
          ref={textRef}
          gap={0}
          className={`transition-transform duration-(--duration-medium-max) ease-(--ease-move) immersive:pointer-events-auto immersive:absolute immersive:group-data-[active=false]:pointer-events-none immersive:group-data-[active=false]:opacity-0 immersive:left-frame ${toColumnClasses(isPage, hasCentredColumn)}`}
        >
          {hasPreface ? (
            <Stack
              className={`${FADE_CLASSES} ${isPage ? 'entrance-delay-200' : ''}`}
            >
              {chapter.preface}
            </Stack>
          ) : (
            <Text
              type="code"
              size="sm"
              color="secondary"
              className={`${toEyebrowClasses(hasCentredColumn)} ${FADE_CLASSES} ${isPage ? 'entrance-delay-200' : ''}`}
            >
              {chapter.eyebrowText ??
                immersive.chapterEyebrow(
                  toChapterNumber(chapterIndex),
                  chapter.eyebrow,
                )}
            </Text>
          )}
          {chapter.kicker}
          <Stack className={toHeadingGapClass(chapter, isPage)}>
            <Heading
              level={chapterIndex === 0 ? 1 : 2}
              type={HEADING_TYPES[chapter.headingSize ?? 'large']}
              id={headingId}
              className={toClassName(
                'font-extrabold',
                chapter.headingClassName,
                chapter.phoneHeadingClassName,
              )}
            >
              <HeadingLines
                title={chapter.title}
                delayedLines={chapter.kicker === undefined ? 0 : 1}
              />
            </Heading>
          </Stack>
          {chapter.content}
        </Stack>
      </Stack>
      <Stack
        aria-hidden="true"
        height={`${String(lengthInViewports * 100)}svh`}
        className="hidden immersive:flex"
      >
        {null}
      </Stack>
    </Stack>
  )
}
