import { Grid } from '@astryxdesign/core/Grid'
import { Link } from '@astryxdesign/core/Link'
import { List, ListItem } from '@astryxdesign/core/List'
import { Stack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'

import { toFaceNumber } from '../../entities/block/to-face-number'
import type {
  HomeChapter,
  HomeSection,
} from '../../entities/home/home-query-options'
import { usePlainText } from '../../entities/metric/use-plain-text'
import { toMilestonePeriodText } from '../../entities/milestone/to-milestone-period-text'
import { useCursorLabel } from '../../features/motion/use-cursor-label'
import { Slab } from '../../features/slab/slab'
import type { Locale } from '../../shared/i18n/locale'
import { toCtaHref } from '../../shared/i18n/to-cta-href'
import { useMessages } from '../../shared/i18n/use-messages'
import { HOME_COPY } from './home-copy'

type SectionOf<Kind extends HomeSection['kind']> = Extract<
  HomeSection,
  { kind: Kind }
>

function HeroStatus({ section }: { section: SectionOf<'profile'> }) {
  const toText = usePlainText()
  return (
    <Stack direction="horizontal" gap={2} align="center">
      {section.isAvailable && (
        <StatusDot
          variant="success"
          label={toText(section.availabilityLabel)}
        />
      )}
      <Text type="label">{toText(section.statusLabel)}</Text>
    </Stack>
  )
}

function FaceList({
  section,
  locale,
}: {
  section: SectionOf<'faces'>
  locale: Locale
}) {
  const toText = usePlainText()
  const { faceDetail } = HOME_COPY[locale]
  return (
    <List density="compact">
      {section.faces.map((face, faceIndex) => {
        const year = String(face.year)
        return (
          <ListItem
            key={face.key}
            startContent={<Text type="code">{toFaceNumber(faceIndex)}</Text>}
            label={toText(face.label)}
            description={
              face.projectTitle === null
                ? year
                : faceDetail(year, toText(face.projectTitle))
            }
          />
        )
      })}
    </List>
  )
}

function SlabGallery({
  section,
  locale,
}: {
  section: SectionOf<'projects'>
  locale: Locale
}) {
  const toText = usePlainText()
  const { immersive } = useMessages()
  const slabCursorLabel = useCursorLabel('slab', immersive.slabCursorLabel)
  return (
    <Grid columns={2} gap={3} role="list" className="perspective-midrange">
      {section.slabs.map((slab, slabIndex) => (
        <Stack role="listitem" key={slab.key}>
          <Slab
            href={toCtaHref(`/lavori/${slab.key}`, locale)}
            ordinal={toFaceNumber(slabIndex)}
            title={toText(slab.title)}
            line={toText(slab.line)}
            colorToken={slab.colorToken}
            cursorLabel={slabCursorLabel}
          />
        </Stack>
      ))}
    </Grid>
  )
}

function Timeline({
  section,
  locale,
}: {
  section: SectionOf<'milestones'>
  locale: Locale
}) {
  const toText = usePlainText()
  const { ongoing } = HOME_COPY[locale]
  return (
    <List hasDividers density="compact">
      {section.milestones.map((milestone) => (
        <ListItem
          key={milestone.key}
          label={toText(milestone.title)}
          description={toMilestonePeriodText(milestone, locale, ongoing)}
        />
      ))}
    </List>
  )
}

function Contacts({ section }: { section: SectionOf<'contacts'> }) {
  const toText = usePlainText()
  return (
    <Stack direction="horizontal" gap={4} className="flex-wrap">
      {section.email !== '' && (
        <Link href={`mailto:${section.email}`}>
          {toText(section.contactLabel)}
        </Link>
      )}
      {section.links.map((link, linkIndex) => (
        <Link key={`${link.href}#${String(linkIndex)}`} href={link.href}>
          {toText(link.label)}
        </Link>
      ))}
    </Stack>
  )
}

function SectionContent({
  section,
  locale,
}: {
  section: HomeSection
  locale: Locale
}) {
  const toText = usePlainText()
  switch (section.kind) {
    case 'profile':
      return <HeroStatus section={section} />
    case 'faces':
      return <FaceList section={section} locale={locale} />
    case 'projects':
      return <SlabGallery section={section} locale={locale} />
    case 'page':
      return section.points.length === 0 ? null : (
        <List listStyle="decimal" density="compact">
          {section.points.map((point, pointIndex) => (
            <ListItem
              key={`${toText(point)}#${String(pointIndex)}`}
              label={toText(point)}
            />
          ))}
        </List>
      )
    case 'milestones':
      return <Timeline section={section} locale={locale} />
    case 'contacts':
      return <Contacts section={section} />
  }
}

/**
 * Everything a Home chapter shows under its heading: its copy, what its
 * source brings (the hero's status, the faces, the slabs, the points, the
 * timeline, the contacts) and its calls to action.
 */
export function HomeChapterContent({
  chapter,
  locale,
}: {
  chapter: HomeChapter
  locale: Locale
}) {
  const toText = usePlainText()
  const body = toText(chapter.body)
  return (
    <Stack gap={6}>
      {body !== '' && (
        <Text type="large" as="p">
          {body}
        </Text>
      )}
      <SectionContent section={chapter.section} locale={locale} />
      {chapter.ctas.length > 0 && (
        <Stack direction="horizontal" gap={4} className="flex-wrap">
          {chapter.ctas.map((cta, ctaIndex) => (
            <Link
              key={`${cta.href}#${String(ctaIndex)}`}
              href={toCtaHref(cta.href, locale)}
            >
              {toText(cta.label)}
            </Link>
          ))}
        </Stack>
      )}
    </Stack>
  )
}
