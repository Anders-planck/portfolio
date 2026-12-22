import { BreadcrumbItem, Breadcrumbs } from '@astryxdesign/core/Breadcrumbs'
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
      direction="horizontal"
      gap={4}
      className="z-10 items-center py-2 immersive:sticky immersive:top-23 immersive:h-0 immersive:py-0 immersive:pl-24"
    >
      <Breadcrumbs label={copy.breadcrumbLabel} variant="supporting">
        <BreadcrumbItem href={toPathnameInLocale(WORK_PATH, locale)}>
          {projects.title}
        </BreadcrumbItem>
        <BreadcrumbItem isCurrent>{title}</BreadcrumbItem>
      </Breadcrumbs>
      <Text type="code" size="sm" color="secondary">
        {position}
      </Text>
    </Stack>
  )
}
