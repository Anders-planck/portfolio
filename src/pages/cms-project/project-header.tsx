import { Button } from '@astryxdesign/core/Button'
import { Link } from '@astryxdesign/core/Link'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { useQuery } from '@tanstack/react-query'

import { SaveStatus } from '../../entities/draft/save-status'
import {
  isSavedDraftUsable,
  type SaveState,
} from '../../entities/draft/use-draft-autosave'
import { projectRowsQueryOptions } from '../../entities/project/project-draft'
import {
  STATUS_BADGE_COLORS,
  toRowStatus,
} from '../../entities/project/to-row-status'
import { LocaleSwitch } from '../../features/locale-switch/locale-switch'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import type { Locale } from '../../shared/i18n/locale'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'

const EDITOR_COPY = CMS_PROJECT_MESSAGES.editor

/** The project's name and state on the site. */
function StatusBadge({ projectKey }: { projectKey: string }) {
  const rows = useQuery(projectRowsQueryOptions())
  const row = rows.data?.find(({ key }) => key === projectKey)
  if (row === undefined) {
    return null
  }
  const { tone, label } = toRowStatus(row)
  return <Token color={STATUS_BADGE_COLORS[tone]} label={label} />
}

/**
 * The top of the editor. The locale switch and publish wait until every edit
 * is saved, so they act on the draft the owner sees; a field in error holds
 * back only itself, and what is saved can be used.
 */
export function ProjectHeader({
  projectKey,
  title,
  locale,
  onLocaleChange,
  saveState,
  onRetry,
  isPublishDisabled,
  onPublish,
}: {
  projectKey: string
  title: string
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  saveState: SaveState
  onRetry: () => void
  isPublishDisabled: boolean
  onPublish: () => Promise<void>
}) {
  return (
    <CmsPageHeader
      title={title === '' ? EDITOR_COPY.untitled : title}
      badge={<StatusBadge projectKey={projectKey} />}
      description={
        // One line of text, as the profile's header: the save state sits 3px
        // under its baseline, without a length of our own; wrapped, the 3px
        // stay in its height, as the boards' vertical-align keeps them.
        <>
          <Text type="body" size="sm">
            <Link
              href={`${CMS_PATHNAME}/progetti`}
              type="body"
              size="sm"
              color="accent"
              hasUnderline
              className="inline"
            >
              {EDITOR_COPY.back}
            </Link>
          </Text>
          {' · '}
          <Text
            type="body"
            size="sm"
            color="secondary"
            className="inline-block"
          >
            <HStack as="span" className="relative top-0.75 -mt-0.75 mb-0.75">
              <SaveStatus
                saveState={saveState}
                onRetry={onRetry}
                look="inline"
              />
            </HStack>
          </Text>
        </>
      }
      actions={
        <>
          <HStack className="min-w-fit">
            <LocaleSwitch
              locale={locale}
              isDisabled={!isSavedDraftUsable(saveState)}
              onChange={onLocaleChange}
            />
          </HStack>
          <Button
            variant="primary"
            label={CMS_MESSAGES.publish.action}
            isDisabled={isPublishDisabled}
            clickAction={onPublish}
          />
        </>
      }
    />
  )
}
