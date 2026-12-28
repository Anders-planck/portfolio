import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { WORK_PATH } from '../../widgets/site-shell/site-sections'
import type { ProjectPageCopy } from './project-page-copy'

/**
 * "Lavori / {title}  n / N" under the header (resolutions 1 and 6), where it
 * stays without pushing the Stage down.
 */
export function ProjectBreadcrumb({
  title,
  position,
  locale,
  copy,
}: {
  title: string
  /** "01 / 09". */
  position: string
  locale: Locale
  copy: ProjectPageCopy
}) {
  const { projects } = useMessages()
  return (
    <Stack
      as="nav"
      aria-label={copy.breadcrumbLabel}
      direction="horizontal"
      gap={2}
      className="z-10 items-center py-2 max-lg:min-h-14 max-lg:px-4 max-lg:pt-3 max-lg:pb-0 immersive:sticky immersive:top-lowered-23 immersive:h-0 immersive:items-start immersive:py-0 immersive:pl-frame"
    >
      <Link
        href={toPathnameInLocale(WORK_PATH, locale)}
        color="secondary"
        hasUnderline
        className="max-lg:inline-flex max-lg:min-h-11 max-lg:items-center"
      >
        <Text size="sm" color="inherit" display="block">
          {projects.title}
        </Text>
      </Link>
      <Text size="sm" color="secondary" aria-hidden="true">
        /
      </Text>
      <Text
        size="sm"
        weight="semibold"
        aria-current="page"
        className="max-lg:flex-1 max-lg:font-normal"
      >
        {title}
      </Text>
      <Text type="code" size="sm" color="secondary" className="lg:ml-2">
        {position}
      </Text>
    </Stack>
  )
}
