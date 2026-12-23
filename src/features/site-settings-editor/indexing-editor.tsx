import { HStack } from '@astryxdesign/core/HStack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'

import type { SiteSettingsFields } from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'

const COPY = CMS_SITE_SETTINGS_MESSAGES

/** A choice of the site: what it is, and its switch. */
export function SwitchLine({
  title,
  value,
  onChange,
}: {
  title: string
  value: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <HStack align="center" justify="between" gap={3} className="h-6">
      <Text type="body" weight="semibold">
        {title}
      </Text>
      <Switch label={title} isLabelHidden value={value} onChange={onChange} />
    </HStack>
  )
}

/**
 * What search engines are given: the sitemap and the Person data of Home.
 * Drafts are never indexed, so that is text (resolution 18).
 */
export function IndexingEditor({
  fields,
  onChange,
}: {
  fields: Pick<SiteSettingsFields, 'isSitemapEnabled' | 'isPersonDataEnabled'>
  onChange: (edit: Partial<SiteSettingsFields>) => void
}) {
  return (
    <VStack gap={4} className="gap-4.5">
      <SwitchLine
        title={COPY.sitemap}
        value={fields.isSitemapEnabled}
        onChange={(isSitemapEnabled) => {
          onChange({ isSitemapEnabled })
        }}
      />
      <SwitchLine
        title={COPY.personData}
        value={fields.isPersonDataEnabled}
        onChange={(isPersonDataEnabled) => {
          onChange({ isPersonDataEnabled })
        }}
      />
      <CmsNotice tone="info" isTopAligned>
        {COPY.draftsNotIndexed}
      </CmsNotice>
    </VStack>
  )
}
