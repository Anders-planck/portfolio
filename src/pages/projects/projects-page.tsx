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

import {
  projectCardsQueryOptions,
  type ProjectKind,
} from '../../entities/project/project-query-options'
import { toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { PROJECTS_PAGE_COPY } from './projects-page-copy'
import { SlabGallery } from './slab-gallery'
import { toKindsPresent, toSlabGalleryItems } from './to-slab-gallery-items'

/**
 * Lavori: the shown projects as slabs, filtered by kind. The route loader
 * fills the query, so the page never renders pending, and a publish
 * reaches the open page live. The shell gives `<main>`.
 */
export function ProjectsPage() {
  const locale = useLocale()
  const { projects, metric } = useMessages()
  const copy = PROJECTS_PAGE_COPY[locale]
  const { data: cards } = useSuspenseQuery(projectCardsQueryOptions(locale))
  const [kind, setKind] = useState<ProjectKind | 'all'>('all')
  const kinds = useMemo(() => toKindsPresent(cards), [cards])
  // A kind whose last project was hidden while open counts as all.
  const activeKind = kind === 'all' || kinds.includes(kind) ? kind : 'all'
  const slabs = useMemo(
    () =>
      toSlabGalleryItems({
        cards,
        kind: activeKind,
        kindLabels: projects.kinds,
        toHref: (key) => toPathnameInLocale(`/lavori/${key}`, locale),
        unavailableLabel: metric.unavailable,
      }),
    [cards, activeKind, projects.kinds, locale, metric.unavailable],
  )

  return (
    <Stack gap={6} paddingInline={8} paddingBlockStart={8}>
      <Stack gap={4} className="md:flex-row md:items-end md:justify-between">
        <Stack gap={2}>
          <Heading level={1}>{projects.title}</Heading>
          <Text color="secondary">{projects.intro}</Text>
          <Text type="supporting" color="secondary">
            {copy.toCountText(String(slabs.length))}
          </Text>
        </Stack>
        {kinds.length > 1 && (
          <SegmentedControl
            label={copy.filterLabel}
            value={activeKind}
            onChange={(value) => {
              setKind(kinds.find((entry) => entry === value) ?? 'all')
            }}
          >
            <SegmentedControlItem value="all" label={copy.allKinds} />
            {kinds.map((entry) => (
              <SegmentedControlItem
                key={entry}
                value={entry}
                label={projects.kinds[entry]}
              />
            ))}
          </SegmentedControl>
        )}
      </Stack>
      {slabs.length === 0 ? (
        <EmptyState title={copy.empty} headingLevel={2} />
      ) : (
        <SlabGallery
          slabs={slabs}
          label={copy.galleryLabel}
          toPositionText={copy.position}
        />
      )}
    </Stack>
  )
}
