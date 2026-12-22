import { Link } from '@astryxdesign/core/Link'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'

const COPY = CMS_MESSAGES.shellFrame

/** At the top of every screen while drafts wait to be published. */
export function DraftsNotice({ count }: { count: number }) {
  const isPhone = useIsPhoneCms()
  return (
    <HStack
      as="aside"
      align="center"
      className="gap-2.5 bg-warning-muted text-on-warning-muted min-h-10 rounded-lg px-3.5 py-2"
    >
      <CmsIcon name="warning" size="md" />
      <Text type="body" color="inherit">
        <Text type="body" weight="semibold" color="inherit">
          {COPY.drafts(count)}
        </Text>
        {!isPhone && ' '}
        {!isPhone && (
          <Text type="body" color="inherit">
            {COPY.draftsDetail}
          </Text>
        )}
      </Text>
      <Link
        href={`${CMS_PATHNAME}/pubblica`}
        color="inherit"
        weight="semibold"
        hasUnderline
        className="ml-auto whitespace-nowrap"
      >
        {isPhone ? COPY.review : COPY.reviewAndPublish}
      </Link>
    </HStack>
  )
}
