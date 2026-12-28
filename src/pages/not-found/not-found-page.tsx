import { Heading } from '@astryxdesign/core/Heading'
import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { useMagnetic } from '../../features/motion/use-magnetic'
import { toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { WORK_PATH } from '../../widgets/site-shell/site-sections'
import { ScatteredPieces } from './scattered-pieces'

const ACTION_CLASSES =
  'inline-flex min-h-12 items-center rounded-full px-6 py-3 no-underline transition-transform duration-(--duration-medium) ease-(--ease-move)'
const RISE_CLASSES = 'motion-safe:animate-hero-rise'

/**
 * The 404 page, in the locale of the address: back home or to the work, so
 * a broken link never loses the reader (user story 22).
 */
export function NotFoundPage() {
  const locale = useLocale()
  const { notFound } = useMessages()
  const magneticRef = useMagnetic<HTMLAnchorElement>()

  return (
    <Stack className="grid w-full grid-cols-1 items-center gap-12 px-4 py-12 lg:grid-cols-2 lg:px-frame lg:pt-11 lg:tall:min-h-below-header lg:tall:content-center lg:tall:pb-32">
      <Stack gap={5} align="start">
        <Text type="code" size="sm" color="secondary" className={RISE_CLASSES}>
          {notFound.eyebrow}
        </Text>
        <Heading
          level={1}
          type="display-2"
          className={`font-extrabold ${RISE_CLASSES} entrance-delay-90`}
        >
          {notFound.title}
        </Heading>
        <Text
          as="p"
          size="lg"
          color="secondary"
          display="block"
          className={`max-w-md ${RISE_CLASSES} entrance-delay-180`}
        >
          {notFound.body}
        </Text>
        <Stack
          direction="horizontal"
          gap={3}
          className={`flex-wrap ${RISE_CLASSES} entrance-delay-180`}
        >
          <Link
            ref={magneticRef}
            href={toPathnameInLocale('/', locale)}
            color="inherit"
            className={`${ACTION_CLASSES} bg-accent-bg text-on-accent`}
          >
            <Text weight="semibold" color="inherit">
              {notFound.homeLink}
            </Text>
          </Link>
          <Link
            href={toPathnameInLocale(WORK_PATH, locale)}
            color="inherit"
            className={`${ACTION_CLASSES} bg-neutral`}
          >
            <Text weight="semibold" color="inherit">
              {notFound.workLink}
            </Text>
          </Link>
        </Stack>
      </Stack>
      <ScatteredPieces />
    </Stack>
  )
}
