import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { toChapterNumber } from '../../entities/chapter/to-chapter-number'
import { usePlainText } from '../../entities/metric/use-plain-text'
import {
  PROJECT_COLOR_CLASSES,
  type ProjectColorToken,
} from '../../entities/project/project-color'
import type { ReadyProject } from '../../entities/project/project-query-options'
import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'
import { Ritratto } from '../../shared/ui/ritratto'
import { WORK_PATH } from '../../widgets/site-shell/site-sections'
import {
  CHAPTER_FADE_CLASSES,
  toUpClasses,
} from '../../widgets/stage/chapter-entrance'
import type { ProjectPageCopy } from './project-page-copy'

/** A cover's first line: the place in the order and the year. */
function CoverTop({ place, year }: { place: string; year: number }) {
  return (
    <Stack as="span" direction="horizontal" justify="between">
      <Text type="code" size="sm" color="inherit">
        {place}
      </Text>
      <Text type="code" size="sm" color="inherit">
        {year}
      </Text>
    </Stack>
  )
}

function toCoverClasses(colorToken: ProjectColorToken) {
  return `justify-between rounded-lg border border-border p-6 ${PROJECT_COLOR_CLASSES[colorToken]}`
}

/**
 * The project's slab, which stands for the Block on a phone (mockup
 * ProgettoMobile): a picture of what the page says, hidden from AT.
 */
export function ProjectCover({ project }: { project: ReadyProject }) {
  const toText = usePlainText()
  return (
    <Stack
      aria-hidden="true"
      className={`mt-2 h-52 lg:hidden ${toCoverClasses(project.colorToken)}`}
    >
      <CoverTop
        place={toChapterNumber(project.position.index)}
        year={project.startedOn.year}
      />
      <Stack gap={2}>
        <Text
          size="xl"
          weight="bold"
          color="inherit"
          className="leading-slab-title"
        >
          {toText(project.line)}
        </Text>
        <Text type="code" size="sm" color="inherit">
          {toText(project.proof)}
        </Text>
      </Stack>
    </Stack>
  )
}

const PILL_CLASSES =
  'flex min-h-12 items-center justify-center rounded-full bg-neutral p-3 no-underline'

/**
 * The close on a phone: the next project as its cover, which opens it, then
 * the previous one and all the work.
 */
export function PhoneNext({
  project,
  locale,
  copy,
  className,
}: {
  project: ReadyProject
  locale: Locale
  copy: ProjectPageCopy
  className: string
}) {
  const toText = usePlainText()
  const { previous, next, position } = project
  return (
    <Stack gap={0} className={className}>
      {next !== null && (
        <Link
          href={toPathnameInLocale(`/lavori/${next.key}`, locale)}
          color="inherit"
          className={`relative block no-underline ${toUpClasses('cards', 0)} max-lg:entrance-delay-0`}
        >
          {/* The portrait points at the next project it stands on. */}
          <Stack as="span" className="absolute right-4 bottom-full lg:hidden">
            <Ritratto gesture="indica" heightRem={6} isMirrored />
          </Stack>
          <Stack
            as="span"
            gap={0}
            className={`min-h-76 ${toCoverClasses(next.colorToken)}`}
          >
            <CoverTop
              place={`${toChapterNumber((position.index % position.total) + 1)} / ${toChapterNumber(position.total)}`}
              year={next.year}
            />
            <Stack as="span" gap={0}>
              <Text
                color="inherit"
                display="block"
                className="pt-8 text-4xl leading-none font-extrabold tracking-section-title text-balance"
              >
                {toText(next.title)}
              </Text>
              <Text
                color="inherit"
                display="block"
                className="leading-lead mt-3"
              >
                {toText(next.subtitle)}
              </Text>
              <Text
                weight="bold"
                color="inherit"
                display="block"
                className="mt-5"
              >
                {copy.openNext}
              </Text>
            </Stack>
          </Stack>
        </Link>
      )}
      <Stack className={`mt-3 grid grid-cols-2 gap-2 ${CHAPTER_FADE_CLASSES}`}>
        {previous !== null && (
          <Link
            href={toPathnameInLocale(`/lavori/${previous.key}`, locale)}
            aria-label={`${copy.previous}: ${toText(previous.title)}`}
            color="inherit"
            className={PILL_CLASSES}
          >
            <Text weight="semibold">{`← ${copy.previous}`}</Text>
          </Link>
        )}
        <Link
          href={toPathnameInLocale(WORK_PATH, locale)}
          color="inherit"
          className={PILL_CLASSES}
        >
          <Text weight="semibold">{copy.allWork}</Text>
        </Link>
      </Stack>
    </Stack>
  )
}
