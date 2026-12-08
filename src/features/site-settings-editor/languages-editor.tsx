import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'

import type { SiteSettingsFields } from '../../entities/site-settings/site-settings-draft'
import { CmsCard } from '../../shared/cms-page/cms-card'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'

const COPY = CMS_SITE_SETTINGS_MESSAGES
const OPTIONAL_LOCALES = ['en', 'fr', 'de'] as const

/**
 * The languages the site serves (cms-navigazione, "Lingue"): Italian is the
 * source and always on; English, French and German switch on and off.
 */
export function LanguagesEditor({
  locales,
  keepsPage,
  onChange,
  onKeepsPageChange,
}: {
  locales: SiteSettingsFields['locales']
  /** Whether the language menu keeps the reader on the same page. */
  keepsPage: boolean
  onChange: (locales: SiteSettingsFields['locales']) => void
  onKeepsPageChange: (keepsPage: boolean) => void
}) {
  return (
    <CmsCard title={COPY.localesSection}>
      <Text type="supporting" as="p">
        {COPY.localesHint}
      </Text>
      <Text type="body">{COPY.localeItalian}</Text>
      {OPTIONAL_LOCALES.map((locale) => (
        <Switch
          key={locale}
          label={COPY.localeSwitch(toMessagesFromLocale(locale).language.name)}
          value={locales[locale]}
          onChange={(isOn) => {
            onChange({ ...locales, [locale]: isOn })
          }}
        />
      ))}
      <Switch
        label={COPY.keepsPageOnSwitch}
        value={keepsPage}
        onChange={(isOn) => {
          onKeepsPageChange(isOn)
        }}
      />
    </CmsCard>
  )
}
