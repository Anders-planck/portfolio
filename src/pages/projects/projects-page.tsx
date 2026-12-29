import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useSuspenseQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { projectCardsQueryOptions } from '../../entities/project/project-query-options'
import { useCursorLabel } from '../../features/motion/use-cursor-label'
import { useMotionSettings } from '../../features/motion/use-motion-settings'
import { toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { Ritratto } from '../../shared/ui/ritratto'
import { PROJECTS_PAGE_COPY, type ProjectsPageCopy } from './projects-page-copy'
import { SlabGallery } from './slab-gallery'
import {
  type FilterGroup,
  toGroupsPresent,
  toSlabGalleryItems,
} from './to-slab-gallery-items'

/** The count; how the slabs pass only where they pass (immersive layout). */
function CountLine({ copy, count }: { copy: ProjectsPageCopy; count: number }) {
  return (
    <>
      {copy.toCountText(count)}
      <Text type="inherit" color="inherit" className="hidden immersive:inline">
        {` · ${copy.galleryHint}`}
      </Text>
    </>
  )
}

/**
 * Phones: beside the title, standing on the filters' row; it points again for
 * each filter. As wide as the title leaves it, or gone under 6rem of height.
 */
function PhonePortrait({ filter }: { filter: FilterGroup | 'all' }) {
  return (
    <Stack className="@container relative flex-1 md:hidden">
      <Stack className="absolute right-0 -bottom-14 @max-[7.4rem]:hidden [--ritratto-room:calc(88cqw-0.5rem)]">
        <Ritratto key={filter} gesture="indica" heightRem={7.75} isMirrored />
      </Stack>
    </Stack>
  )
}

/**
 * Under 1024px (mobile board) the filters scroll to the screen's edges.
 *
 * Lavori: the shown projects as slabs, filtered by kind. The route loader
 * fills the query, so the page never renders pending, and a publish
 * reaches the open page live. The shell gives `<main>`.
 */
export function ProjectsPage() {
  const locale = useLocale()
  const motion = useMotionSettings()
  const { projects, metric, immersive } = useMessages()
  const slabCursorLabel = useCursorLabel('slab', immersive.slabCursorLabel)
  const { isTitleLinesOn } = useMotionSettings().knobs
  const copy = PROJECTS_PAGE_COPY[locale]
  const { data: cards } = useSuspenseQuery(projectCardsQueryOptions(locale))
  const [group, setGroup] = useState<FilterGroup | 'all'>('all')
  const groups = useMemo(() => toGroupsPresent(cards), [cards])
  // A filter whose last project was hidden while open counts as all.
  const activeGroup = group === 'all' || groups.includes(group) ? group : 'all'
  const slabs = useMemo(
    () =>
      toSlabGalleryItems({
        cards,
        group: activeGroup,
        kindLabels: projects.kinds,
        toHref: (key) => toPathnameInLocale(`/lavori/${key}`, locale),
        unavailableLabel: metric.unavailable,
      }),
    [cards, activeGroup, projects.kinds, locale, metric.unavailable],
  )

  const header = (
    <Stack
      gap={4}
      className="max-lg:gap-5 md:flex-row md:items-end md:justify-between"
    >
      <Stack gap={0}>
        <Stack direction="horizontal">
          <Heading level={1} type="display-1" className="font-extrabold">
            <Text type="inherit" className="line-clip">
              <Text
                type="inherit"
                display="block"
                className={isTitleLinesOn ? 'motion-safe:animate-rise' : ''}
              >
                {projects.title}
              </Text>
            </Text>
          </Heading>
          <PhonePortrait filter={activeGroup} />
        </Stack>
        <Text
          as="p"
          color="secondary"
          display="block"
          className="mt-3 motion-safe:animate-fade entrance-delay-200"
        >
          <CountLine copy={copy} count={slabs.length} />
        </Text>
      </Stack>
      {groups.length > 1 && (
        <Stack className="max-w-full overflow-x-auto max-lg:-mx-4 max-lg:max-w-none max-lg:px-4">
          <SegmentedControl
            label={copy.filterLabel}
            size="lg"
            className="w-max max-w-none motion-safe:animate-fade entrance-delay-200 p-filter-inset max-lg:gap-1 max-lg:*:min-h-11"
            value={activeGroup}
            onChange={(value) => {
              setGroup(groups.find((entry) => entry === value) ?? 'all')
              window.scrollTo({
                top: 0,
                behavior: motion.mode === 'reduced' ? 'auto' : 'smooth',
              })
            }}
          >
            <SegmentedControlItem value="all" label={copy.allKinds} />
            {groups.map((entry) => (
              <SegmentedControlItem
                key={entry}
                value={entry}
                label={copy.groups[entry]}
              />
            ))}
          </SegmentedControl>
        </Stack>
      )}
    </Stack>
  )

  if (slabs.length === 0) {
    return (
      <Stack gap={6} className="px-4 pt-8 lg:px-frame immersive:px-8">
        {header}
        <EmptyState title={copy.empty} headingLevel={2} />
      </Stack>
    )
  }
  return (
    <Stack className="px-4 pt-8 pb-12 lg:px-frame lg:pb-0 immersive:p-0">
      <SlabGallery
        header={header}
        slabs={slabs}
        label={copy.galleryLabel}
        toPositionText={copy.position}
        cursorLabel={slabCursorLabel}
      />
    </Stack>
  )
}
