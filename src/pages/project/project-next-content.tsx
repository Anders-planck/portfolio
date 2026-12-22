import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { usePlainText } from '../../entities/metric/use-plain-text'
import type { ReadyProject } from '../../entities/project/project-query-options'
import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'
import { WORK_PATH } from '../../widgets/site-shell/site-sections'
import { ChapterCall } from '../../widgets/stage/chapter-call'
import { CHAPTER_FADE_CLASSES } from '../../widgets/stage/chapter-entrance'
import type { ProjectPageCopy } from './project-page-copy'
import { PhoneNext } from './project-phone'

/** The closing chapter under the next project's title. */
export function NextContent({
  project,
  locale,
  copy,
}: {
  project: ReadyProject
  locale: Locale
  copy: ProjectPageCopy
}) {
  const toText = usePlainText()
  const { previous, next } = project
  return (
    <>
      <PhoneNext
        project={project}
        locale={locale}
        copy={copy}
        className="lg:hidden"
      />
      <Stack gap={0} className="max-lg:hidden">
        {next !== null && (
          <Text
            as="p"
            size="lg"
            color="secondary"
            display="block"
            className={`mt-5 ${CHAPTER_FADE_CLASSES}`}
          >
            {toText(next.subtitle)}
          </Text>
        )}
        <Stack
          direction="horizontal"
          gap={5}
          className={`mt-8 items-center ${CHAPTER_FADE_CLASSES}`}
        >
          {next !== null && (
            <ChapterCall
              href={toPathnameInLocale(`/lavori/${next.key}`, locale)}
              label={copy.openNext}
              cursorLabel={copy.cursorOpen}
              isInRow
            />
          )}
          <Link
            href={toPathnameInLocale(WORK_PATH, locale)}
            color="inherit"
            hasUnderline
            className="inline-flex min-h-11 items-center"
          >
            <Text weight="semibold">{copy.allWork}</Text>
          </Link>
        </Stack>
        {previous !== null && (
          <Link
            href={toPathnameInLocale(`/lavori/${previous.key}`, locale)}
            color="secondary"
            className={`mt-8 inline-flex min-h-11 w-fit items-center no-underline ${CHAPTER_FADE_CLASSES}`}
          >
            <Stack
              as="span"
              direction="horizontal"
              gap={2}
              className="items-center text-sm leading-normal"
            >
              <Text size="sm" color="inherit" aria-hidden="true">
                ←
              </Text>
              {copy.previous}
              <Text size="sm" weight="bold" color="primary">
                {toText(previous.title)}
              </Text>
            </Stack>
          </Link>
        )}
      </Stack>
    </>
  )
}
