import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'

import type { SiteSettingsFields } from '../../entities/site-settings/site-settings-draft'
import { CmsCard } from '../../shared/cms-page/cms-card'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'

const COPY = CMS_SITE_SETTINGS_MESSAGES
const OPTIONAL_LOCALES = ['en', 'fr', 'de'] as const

/**
 * The languages the site serves (cms-navigazione, "Lingue"): Italian is the
 * source and always on; English, French and German switch on and off. The
 * fallback and the address prefixes are fixed, so they are text.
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
      <HStack gap={2} wrap="wrap">
        <Token color="green" label={COPY.localeItalian} />
        {OPTIONAL_LOCALES.map((locale) => {
          return (
            <Token
              key={locale}
              color={locales[locale] ? 'green' : 'default'}
              label={locale.toUpperCase()}
              aria-pressed={locales[locale]}
              onClick={() => {
                onChange({ ...locales, [locale]: !locales[locale] })
              }}
            />
          )
        })}
      </HStack>
      <VStack gap={1}>
        <Text weight="semibold">{COPY.missingTranslation}</Text>
        <Text as="p">{COPY.missingTranslationRule}</Text>
      </VStack>
      <Switch
        label={COPY.keepsPageOnSwitch}
        value={keepsPage}
        onChange={onKeepsPageChange}
      />
      <VStack justify="center" className="min-h-9">
        <Text weight="bold">{COPY.localePrefix}</Text>
      </VStack>
    </CmsCard>
  )
}
