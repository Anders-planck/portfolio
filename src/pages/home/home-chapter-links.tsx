import { Button } from '@astryxdesign/core/Button'
import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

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
      // On phones (mockup HomeMobile): the address across, the links in two.
      className={`mt-8 flex-wrap max-lg:grid max-lg:grid-cols-2 max-lg:gap-2 ${FADE_CLASSES}`}
    >
      {section.email !== '' && (
        <Button
          ref={contactRef}
          href={`mailto:${section.email}`}
          label={toText(section.contactLabel)}
          variant="primary"
          size="lg"
          className="h-auto min-h-14 rounded-full px-8 py-4 text-lg leading-7.5 font-bold max-lg:col-span-2 max-lg:px-4 max-lg:py-3 transition-transform duration-(--duration-medium) ease-(--ease-move)"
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
          className="max-lg:flex max-lg:min-h-12 max-lg:items-center max-lg:justify-center max-lg:rounded-full max-lg:bg-neutral max-lg:no-underline"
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
}: {
  chapter: HomeChapter
  locale: Locale
  areButtons: boolean
}) {
  const toText = usePlainText()
  if (chapter.ctas.length === 0) {
    return null
  }
  return (
    <Stack
      direction="horizontal"
      gap={3}
      className={`${areButtons ? 'mt-6 max-lg:grid max-lg:grid-cols-2 max-lg:gap-2' : `${toLinkMarginClass(chapter)} max-lg:mt-3`} flex-wrap ${FADE_CLASSES}`}
    >
      {chapter.ctas.map((cta, ctaIndex) => {
        const href = toCtaHref(cta.href, locale)
        return areButtons ? (
          <Button
            key={`${cta.href}#${String(ctaIndex)}`}
            href={href}
            label={toText(cta.label)}
            variant={ctaIndex === 0 ? 'primary' : 'secondary'}
            size="lg"
            className="min-h-12 rounded-full px-6 font-semibold max-lg:px-4"
          />
        ) : (
          <Link
            key={`${cta.href}#${String(ctaIndex)}`}
            href={href}
            weight="semibold"
            color="primary"
            hasUnderline
            className="max-lg:inline-flex max-lg:min-h-11 max-lg:items-center"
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
