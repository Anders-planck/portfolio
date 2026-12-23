import { Text } from '@astryxdesign/core/Text'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsNotice, CmsNoticeLink } from '../../shared/ui/cms/cms-notice'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'

const COPY = CMS_MESSAGES.shellFrame

/** At the top of every screen while drafts wait to be published. */
export function DraftsNotice({ count }: { count: number }) {
  const isPhone = useIsPhoneCms()
  return (
    <CmsNotice
      lead={COPY.drafts(count)}
      action={
        <CmsNoticeLink href={`${CMS_PATHNAME}/pubblica`}>
          {isPhone ? COPY.review : COPY.reviewAndPublish}
        </CmsNoticeLink>
      }
    >
      {isPhone ? undefined : (
        <Text type="body" color="inherit">
          {COPY.draftsDetail}
        </Text>
      )}
    </CmsNotice>
  )
}
