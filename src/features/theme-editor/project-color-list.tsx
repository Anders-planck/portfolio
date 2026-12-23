import { Center } from '@astryxdesign/core/Center'
import { HStack } from '@astryxdesign/core/HStack'
import { Item } from '@astryxdesign/core/Item'
import { Text } from '@astryxdesign/core/Text'

import type { ProjectChoice } from '../../entities/project/project-choices-query-options'
import {
  PROJECT_COLOR_CLASSES,
  type ProjectColorToken,
} from '../../entities/project/project-color'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList } from '../../shared/ui/cms/cms-list'
import {
  useIsNarrowCms,
  useIsPhoneCms,
} from '../../shared/ui/cms/use-cms-viewport'

const COPY = CMS_THEME_MESSAGES

// The same ring as a `CmsRow`, whose rows are taller than the board's here.
const SELECTED_CLASS =
  'bg-(--cms-selected-color) inset-ring-2 inset-ring-(--cms-selected-ring) first:rounded-t-(--cms-list-inner-radius) last:rounded-b-(--cms-list-inner-radius)'

export function toProjectNumber(index: number) {
  return String(index + 1).padStart(2, '0')
}

/** The projects with their colours; a row opens its colour in the panel. */
export function ProjectColorList({
  projects,
  low,
  openKey,
  onOpen,
}: {
  projects: ProjectChoice[]
  /** The tokens that do not keep the contrast: said on the row itself. */
  low: ReadonlySet<ProjectColorToken>
  openKey: string | undefined
  onOpen: (key: string) => void
}) {
  const isPhone = useIsPhoneCms()
  const lines = useIsNarrowCms() ? 0 : 1
  if (projects.length === 0) {
    return <Text type="body">{COPY.noProjects}</Text>
  }
  return (
    <CmsList label={COPY.projectColorsSection}>
      {projects.map(({ key, title, colorToken }, index) => (
        <Item
          as="li"
          key={key}
          isSelected={openKey === key}
          onClick={() => {
            onOpen(key)
          }}
          className={`${openKey === key ? SELECTED_CLASS : 'bg-surface hover:bg-(--cms-row-hover)'} min-h-11.5 ${isPhone ? 'gap-2.5' : 'gap-3.5'} rounded-none px-3.5 py-1.5`}
          startContent={
            <Center
              aria-hidden
              className={`size-8 rounded-md border border-(--color-text-primary)/10 ${PROJECT_COLOR_CLASSES[colorToken]}`}
            >
              <Text type="body" size="xsm" weight="semibold" color="inherit">
                {toProjectNumber(index)}
              </Text>
            </Center>
          }
          label={
            <Text type="body" weight="semibold" maxLines={lines}>
              {title === '' ? COPY.untitled : title}
            </Text>
          }
          endContent={
            <HStack gap={3} align="center" className="gap-3.5">
              {low.has(colorToken) && (
                <Text
                  type="supporting"
                  weight="semibold"
                  className="text-on-warning-muted"
                >
                  {COPY.lowMark}
                </Text>
              )}
              <Text type="body" size="xsm" color="secondary">
                {COPY.tokens[colorToken]}
              </Text>
              {!isPhone && (
                <HStack className="text-(--cms-faint-color)">
                  <CmsIcon name="chevron" />
                </HStack>
              )}
            </HStack>
          }
        />
      ))}
    </CmsList>
  )
}
