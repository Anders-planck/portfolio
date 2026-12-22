import { VStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'

import type { SiteSettingsFields } from '../../entities/site-settings/site-settings-draft'
import { CmsCard } from '../../shared/cms-page/cms-card'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'

const COPY = CMS_SITE_SETTINGS_MESSAGES

/**
 * What search engines are given (cms-navigazione, "Indicizzazione"): the
 * sitemap and the Person data of Home. Drafts are never indexed, so that is
 * text (resolution 18).
 */
export function IndexingEditor({
  fields,
  onChange,
}: {
  fields: Pick<SiteSettingsFields, 'isSitemapEnabled' | 'isPersonDataEnabled'>
  onChange: (edit: Partial<SiteSettingsFields>) => void
}) {
  return (
    <CmsCard title={COPY.indexingSection}>
      <Switch
        label={COPY.sitemap}
        value={fields.isSitemapEnabled}
        onChange={(isSitemapEnabled) => {
          onChange({ isSitemapEnabled })
        }}
      />
      <VStack justify="center" className="min-h-9">
        <Text weight="bold">{COPY.draftsNotIndexed}</Text>
      </VStack>
      <Switch
        label={COPY.personData}
        value={fields.isPersonDataEnabled}
        onChange={(isPersonDataEnabled) => {
          onChange({ isPersonDataEnabled })
        }}
      />
    </CmsCard>
  )
}
