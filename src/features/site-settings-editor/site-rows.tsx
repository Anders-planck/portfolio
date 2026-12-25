import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/VStack'

import type { SiteSettingsFields } from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { RowMark } from '../../shared/ui/row-mark'
import { BUILT_IN_REDIRECTS } from './redirects-editor'
import { type SettingsPanelKey, SITE_PANELS } from './settings-panel-keys'

const COPY = CMS_SITE_SETTINGS_MESSAGES

const ROWS = {
  languages: {
    mark: () => 'IT',
    title: COPY.localesSection,
    summary: ({ locales }: SiteSettingsFields) =>
      [
        'IT',
        ...(['en', 'fr', 'de'] as const)
          .filter((locale) => locales[locale])
          .map((locale) => locale.toUpperCase()),
      ].join(', '),
  },
  redirects: {
    mark: () => '→',
    title: COPY.redirectsSection,
    summary: ({ redirects }: SiteSettingsFields, wrongRedirectCount: number) =>
      COPY.redirectsSummary(
        BUILT_IN_REDIRECTS.length,
        redirects.length,
        wrongRedirectCount,
      ),
  },
  indexing: {
    mark: () => 'G',
    title: COPY.indexingSection,
    summary: () => COPY.indexingSummary,
  },
}

/** The settings of the whole site, a row each. */
export function SiteRows({
  fields,
  wrongRedirectCount,
  openKey,
  onOpen,
}: {
  fields: SiteSettingsFields
  /** How many of the owner's redirects break a publish rule. */
  wrongRedirectCount: number
  openKey: SettingsPanelKey | null
  onOpen: (key: SettingsPanelKey) => void
}) {
  return (
    <VStack gap={3}>
      <Heading level={3} accessibilityLevel={2}>
        {COPY.siteSection}
      </Heading>
      <CmsList label={COPY.siteSection}>
        {SITE_PANELS.map((key) => (
          <CmsRow
            key={key}
            lead={
              <RowMark
                mark={ROWS[key].mark()}
                tone="bg-muted text-primary border-transparent"
              />
            }
            title={ROWS[key].title}
            description={ROWS[key].summary(fields, wrongRedirectCount)}
            hasChevron
            isSelected={openKey === key}
            onClick={() => {
              onOpen(key)
            }}
          />
        ))}
      </CmsList>
    </VStack>
  )
}
