import { Link } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'

import { toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { WORK_PATH } from '../../widgets/site-shell/site-sections'
import {
  STATE_ACTION_CLASSES,
  StatePage,
} from '../../widgets/state-page/state-page'

/** The Home before it is published (board Vuota): the way to the work. */
export function HomeEmptyPage({ title }: { title: string }) {
  const locale = useLocale()
  const { notFound } = useMessages()
  return (
    <StatePage
      title={title}
      gesture="scrive"
      actions={
        <Link
          href={toPathnameInLocale(WORK_PATH, locale)}
          color="inherit"
          className={`${STATE_ACTION_CLASSES} bg-neutral`}
        >
          <Text weight="semibold" color="inherit">
            {notFound.workLink}
          </Text>
        </Link>
      }
    />
  )
}
