import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { toFaceNumber } from '../../entities/block/to-face-number'
import type { HomeSection } from '../../entities/home/home-query-options'
import { usePlainText } from '../../entities/metric/use-plain-text'
import { toMilestonePeriodText } from '../../entities/milestone/to-milestone-period-text'
import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'
import { Slab } from '../../features/slab/slab'
import type { Locale } from '../../shared/i18n/locale'
import { toCtaHref } from '../../shared/i18n/to-cta-href'
import { Ritratto } from '../../shared/ui/ritratto'
import { ENTRY_UP_CLASSES, toEntryDelayClass } from './home-chapter-entrance'
import { HOME_COPY } from './home-copy'

type SectionOf<Kind extends HomeSection['kind']> = Extract<
  HomeSection,
  { kind: Kind }
>

/**
 * The faces in the linear layout: a card each, two to a row on phones (mockup
 * HomeMobile), all in one row from 1024px (board HomeLineare).
 */
export function FaceCards({
  section,
  locale,
}: {
  section: SectionOf<'faces'>
  locale: Locale
}) {
  const toText = usePlainText()
  return (
    <Stack
      as="ul"
      gap={2}
      className="mt-6 grid list-none grid-cols-2 p-0 lg:flex lg:flex-row lg:flex-wrap"
    >
      {section.faces.map((face, faceIndex) => (
        <Stack
          as="li"
          key={face.key}
          className={`${ENTRY_UP_CLASSES} ${toEntryDelayClass('faces', faceIndex)}`}
        >
          <Link
            href={toCtaHref(
              face.projectKey === null
                ? '/lavori'
                : `/lavori/${face.projectKey}`,
              locale,
            )}
            display="block"
            color="inherit"
            className={`rounded-xs border border-border no-underline ${PROJECT_COLOR_CLASSES[face.colorToken]}`}
          >
            <Stack justify="between" className="min-h-43.5 p-4">
              <Text type="code" size="sm" color="inherit">
                {toFaceNumber(faceIndex)}
              </Text>
              <Stack as="span" gap={1}>
                <Text
                  size="lg"
                  weight="bold"
                  color="inherit"
                  className="leading-slab-title"
                >
                  {toText(face.label)}
                </Text>
                {face.projectTitle !== null && (
                  <Text size="sm" color="inherit">
                    {`→ ${toText(face.projectTitle)}`}
                  </Text>
                )}
              </Stack>
            </Stack>
          </Link>
        </Stack>
      ))}
    </Stack>
  )
}

/** The linear layout's gallery: the slabs as a grid (the Block lays them out when immersive). */
export function SlabGrid({
  section,
  locale,
}: {
  section: SectionOf<'projects'>
  locale: Locale
}) {
  const toText = usePlainText()
  return (
    <Stack
      role="list"
      gap={3}
      className="mt-6 grid grid-cols-3 max-lg:relative max-lg:mt-10 max-lg:grid-cols-1 max-lg:gap-2 immersive:hidden"
    >
      {/* On a phone the portrait points at the list it stands on (board HomeMobile). */}
      <Stack className="absolute right-4 bottom-full lg:hidden">
        <Ritratto gesture="indica" heightRem={5.25} isMirrored />
      </Stack>
      {section.slabs.map((slab, slabIndex) => (
        <Stack
          role="listitem"
          key={slab.key}
          className={`${ENTRY_UP_CLASSES} ${toEntryDelayClass('faces', slabIndex)}`}
        >
          <Slab
            href={toCtaHref(`/lavori/${slab.key}`, locale)}
            ordinal={toFaceNumber(slabIndex)}
            title={toText(slab.title)}
            line={toText(slab.line)}
            colorToken={slab.colorToken}
            year={slab.year}
          />
        </Stack>
      ))}
    </Stack>
  )
}

export function PointList({ section }: { section: SectionOf<'page'> }) {
  const toText = usePlainText()
  if (section.points.length === 0) {
    return null
  }
  return (
    <Stack as="ol" gap={2} className="m-0 list-none p-0">
      {section.points.map((point, pointIndex) => (
        <Stack
          as="li"
          key={`${toText(point)}#${String(pointIndex)}`}
          direction="horizontal"
          gap={3}
          className={`items-baseline ${ENTRY_UP_CLASSES} ${toEntryDelayClass('points', pointIndex)}`}
        >
          {/* A bare ordinal, the same in every locale: no copy to translate. */}
          <Text type="code" size="sm" color="secondary">
            {toFaceNumber(pointIndex)}
          </Text>
          <Text weight="bold">{toText(point)}</Text>
        </Stack>
      ))}
    </Stack>
  )
}

export function Timeline({
  section,
  locale,
}: {
  section: SectionOf<'milestones'>
  locale: Locale
}) {
  const toText = usePlainText()
  const { ongoing } = HOME_COPY[locale]
  return (
    <Stack
      as="ol"
      gap={3}
      className="list-none border-l-2 border-accent-bg p-0 pl-6 max-lg:m-0 linear:gap-4 linear:pl-5"
    >
      {section.milestones.map((milestone, milestoneIndex) => (
        <Stack
          as="li"
          key={milestone.key}
          className={`${ENTRY_UP_CLASSES} ${toEntryDelayClass('milestones', milestoneIndex)}`}
        >
          <Text
            type="code"
            size="sm"
            color="secondary"
            className="relative top-px leading-6"
          >
            {toMilestonePeriodText(milestone, locale, ongoing)}
          </Text>
          <Text size="lg" weight="bold" className="linear:leading-step-title">
            {toText(milestone.title)}
          </Text>
        </Stack>
      ))}
    </Stack>
  )
}
