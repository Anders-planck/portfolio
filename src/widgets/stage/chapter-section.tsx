import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useId } from 'react'

import { toChapterNumber } from '../../entities/chapter/to-chapter-number'
import { useParallax } from '../../features/motion/use-parallax'
import { useMessages } from '../../shared/i18n/use-messages'
import type { StageChapter, StageHeadingSize } from './stage-chapter'

const HEADING_TYPES = {
  large: 'display-1',
  medium: 'display-2',
  small: 'display-3',
} as const satisfies Record<StageHeadingSize, string>

/** The delay of a heading line after the one above it. */
const LINE_DELAY_CLASSES = [
  '',
  'entrance-delay-70',
  'entrance-delay-140',
] as const

function HeadingLines({ title }: { title: string }) {
  return title.split('\n').map((line, lineIndex) => (
    <Stack key={line} as="span" className="line-clip">
      <Stack
        as="span"
        className={`block immersive:group-data-[active=true]:animate-rise ${LINE_DELAY_CLASSES[Math.min(lineIndex, LINE_DELAY_CLASSES.length - 1)] ?? ''}`}
      >
        {line}
      </Stack>
    </Stack>
  ))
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
}: {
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
      className="group scroll-mt-header immersive:relative immersive:scroll-mt-0"
    >
      <Stack className="immersive:sticky immersive:top-0 immersive:h-0">
        <Stack
          ref={textRef}
          gap={0}
          className="transition-transform duration-(--duration-medium-max) ease-(--ease-move) immersive:pointer-events-auto immersive:absolute immersive:group-data-[active=false]:pointer-events-none immersive:group-data-[active=false]:opacity-0 immersive:top-34 immersive:left-24 immersive:w-124"
        >
          {hasPreface ? (
            <Stack className="immersive:group-data-[active=true]:animate-fade">
              {chapter.preface}
            </Stack>
          ) : (
            <Text
              type="code"
              size="sm"
              color="secondary"
              className="relative top-px leading-6 immersive:group-data-[active=true]:animate-fade"
            >
              {immersive.chapterEyebrow(
                toChapterNumber(chapterIndex),
                chapter.eyebrow,
              )}
            </Text>
          )}
          <Stack className={hasPreface ? 'mt-5' : 'mt-3'}>
            <Heading
              level={chapterIndex === 0 ? 1 : 2}
              type={HEADING_TYPES[chapter.headingSize ?? 'large']}
              id={headingId}
              className="font-extrabold"
            >
              <HeadingLines title={chapter.title} />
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
