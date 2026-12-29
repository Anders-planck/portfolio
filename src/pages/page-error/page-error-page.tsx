import { Link } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'
import { useRouter } from '@tanstack/react-router'

import { toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import {
  STATE_ACTION_CLASSES,
  StatePage,
} from '../../widgets/state-page/state-page'

/**
 * What a page shows when its data could not be loaded (Convex unreachable,
 * a chunk that failed), board Errore: inside the shell, in the locale of
 * the address, with a retry that loads the page again and the way home.
 */
export function PageErrorPage() {
  const { pageError, notFound } = useMessages()
  const locale = useLocale()
  const router = useRouter()

  return (
    <StatePage
      title={pageError.title}
      body={pageError.body}
      gesture="errore"
      actions={
        <>
          <button
            type="button"
            className={`${STATE_ACTION_CLASSES} cursor-pointer bg-accent-bg text-on-accent`}
            onClick={() => {
              void router.invalidate()
            }}
          >
            <Text weight="semibold" color="inherit">
              {pageError.retry}
            </Text>
          </button>
          <Link
            href={toPathnameInLocale('/', locale)}
            color="inherit"
            className={`${STATE_ACTION_CLASSES} bg-neutral`}
          >
            <Text weight="semibold" color="inherit">
              {notFound.homeLink}
            </Text>
          </Link>
        </>
      }
    />
  )
}
