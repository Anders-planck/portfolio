import { Link } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'

import { useMagnetic } from '../../features/motion/use-magnetic'
import { toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { WORK_PATH } from '../../widgets/site-shell/site-sections'
import {
  STATE_ACTION_CLASSES,
  StatePage,
} from '../../widgets/state-page/state-page'
import { ScatteredPieces } from './scattered-pieces'

/**
 * The 404 page, in the locale of the address: back home or to the work, so
 * a broken link never loses the reader (user story 22).
 */
export function NotFoundPage() {
  const locale = useLocale()
  const { notFound } = useMessages()
  const magneticRef = useMagnetic<HTMLAnchorElement>()

  return (
    <StatePage
      eyebrow={notFound.eyebrow}
      title={notFound.title}
      body={notFound.body}
      gesture="404"
      aside={<ScatteredPieces />}
      actions={
        <>
          <Link
            ref={magneticRef}
            href={toPathnameInLocale('/', locale)}
            color="inherit"
            className={`${STATE_ACTION_CLASSES} bg-accent-bg text-on-accent`}
          >
            <Text weight="semibold" color="inherit">
              {notFound.homeLink}
            </Text>
          </Link>
          <Link
            href={toPathnameInLocale(WORK_PATH, locale)}
            color="inherit"
            className={`${STATE_ACTION_CLASSES} bg-neutral`}
          >
            <Text weight="semibold" color="inherit">
              {notFound.workLink}
            </Text>
          </Link>
        </>
      }
    />
  )
}
