import { Link } from '@astryxdesign/core/Link'
import { Text } from '@astryxdesign/core/Text'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'

const COPY = CMS_MESSAGES.shellFrame

/** At the top of every screen while drafts wait to be published. */
export function DraftsNotice({ count }: { count: number }) {
  const isPhone = useIsPhoneCms()
  return (
    <CmsNotice
      action={
        <Link
          href={`${CMS_PATHNAME}/pubblica`}
          color="inherit"
          weight="semibold"
          hasUnderline
          className="-my-3.5 py-3.5 whitespace-nowrap"
        >
          {isPhone ? COPY.review : COPY.reviewAndPublish}
        </Link>
      }
    >
      <Text type="body" weight="semibold" color="inherit">
        {COPY.drafts(count)}
      </Text>
      {!isPhone && ' '}
      {!isPhone && (
        <Text type="body" color="inherit">
          {COPY.draftsDetail}
        </Text>
      )}
    </CmsNotice>
  )
}
