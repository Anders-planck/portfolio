import { Button } from '@astryxdesign/core/Button'
import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

import type {
  HomeChapter,
  HomeSection,
} from '../../entities/home/home-query-options'
import { usePlainText } from '../../entities/metric/use-plain-text'
import { useMagnetic } from '../../features/motion/use-magnetic'
import type { Locale } from '../../shared/i18n/locale'
import { toCtaHref } from '../../shared/i18n/to-cta-href'
import { FADE_CLASSES } from '../../widgets/stage/chapter-entrance'

type SectionOf<Kind extends HomeSection['kind']> = Extract<
  HomeSection,
  { kind: Kind }
>

export function Contacts({ section }: { section: SectionOf<'contacts'> }) {
  const toText = usePlainText()
  const contactRef = useMagnetic<HTMLButtonElement>()
  return (
    <Stack
      direction="horizontal"
      align="center"
      gap={3}
      // Linear: pills, on phones the address across and the links in two
      // (mockup HomeMobile), from 1024px all in one row (board HomeLineare).
      className={`mt-8 flex-wrap linear:gap-2 max-lg:grid max-lg:grid-cols-2 ${FADE_CLASSES}`}
    >
      {section.email !== '' && (
        <Button
          ref={contactRef}
          href={`mailto:${section.email}`}
          label={toText(section.contactLabel)}
          variant="primary"
          size="lg"
          className="h-auto min-h-14 rounded-full px-8 py-4 text-lg leading-7.5 font-bold lg:linear:py-3 max-lg:col-span-2 max-lg:px-4 max-lg:py-3 transition-transform duration-(--duration-medium) ease-(--ease-move)"
        >
          <Stack
            as="span"
            data-magnet-label=""
            className="inline-block transition-transform duration-(--duration-medium) ease-(--ease-move)"
          >
            {toText(section.contactLabel)}
          </Stack>
        </Button>
      )}
      {section.links.map((link, linkIndex) => (
        <Link
          key={`${link.href}#${String(linkIndex)}`}
          href={link.href}
          weight="semibold"
          color="primary"
          hasUnderline
          className="linear:flex linear:min-h-12 linear:items-center linear:justify-center linear:rounded-full linear:bg-neutral linear:no-underline lg:linear:px-6"
        >
          {toText(link.label)}
        </Link>
      ))}
    </Stack>
  )
}

/** The gallery's link sits closer to its heading than the other chapters' do. */
function toLinkMarginClass({ section }: HomeChapter) {
  return section.kind === 'projects' ? 'mt-3' : 'mt-5'
}

/** The links under a chapter's text: pills at the opening, a plain link elsewhere. */
export function CallsToAction({
  chapter,
  locale,
  areButtons,
  portrait,
}: {
  chapter: HomeChapter
  locale: Locale
  areButtons: boolean
  /** On a phone, the portrait resting on the row (board HomeMobile). */
  portrait?: ReactNode
}) {
  const toText = usePlainText()
  if (chapter.ctas.length === 0) {
    return null
  }
  return (
    <Stack
      direction="horizontal"
      gap={3}
      className={`max-lg:relative ${areButtons ? 'mt-6 linear:gap-2 lg:linear:items-stretch max-lg:grid max-lg:grid-cols-2' : `${toLinkMarginClass(chapter)} linear:mt-3`} flex-wrap ${FADE_CLASSES}`}
    >
      {portrait}
      {chapter.ctas.map((cta, ctaIndex) => {
        const href = toCtaHref(cta.href, locale)
        return areButtons ? (
          <Button
            key={`${cta.href}#${String(ctaIndex)}`}
            href={href}
            label={toText(cta.label)}
            variant={ctaIndex === 0 ? 'primary' : 'secondary'}
            size="lg"
            className="min-h-12 rounded-full px-6 font-semibold lg:linear:h-auto max-lg:px-4"
          />
        ) : (
          <Link
            key={`${cta.href}#${String(ctaIndex)}`}
            href={href}
            weight="semibold"
            color="primary"
            hasUnderline
            className="linear:inline-flex linear:min-h-11 linear:items-center"
          >
            {`${toText(cta.label)} →`}
          </Link>
        )
      })}
    </Stack>
  )
}

export function Lead({
  text,
  maxWidthClass,
}: {
  text: string
  maxWidthClass: string
}) {
  return text === '' ? null : (
    <Text
      type="large"
      as="p"
      weight="normal"
      color="secondary"
      className={`mt-5 ${maxWidthClass} ${FADE_CLASSES}`}
    >
      {text}
    </Text>
  )
}
