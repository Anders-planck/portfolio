import { HStack } from '@astryxdesign/core/HStack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import type { ReactNode } from 'react'

import type { SiteSettingsFields } from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsList } from '../../shared/ui/cms/cms-list'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { RowMark } from '../../shared/ui/row-mark'
import { SwitchLine } from './indexing-editor'

const COPY = CMS_SITE_SETTINGS_MESSAGES
const OPTIONAL_LOCALES = ['en', 'fr', 'de'] as const

function LocaleLine({
  mark,
  name,
  detail,
  children,
}: {
  mark: string
  name: string
  detail: string
  children: ReactNode
}) {
  return (
    <HStack
      as="li"
      align="center"
      className="bg-surface gap-3.5 px-3.5 py-2.25"
    >
      <RowMark mark={mark} tone="bg-muted text-primary border-transparent" />
      <VStack className="min-w-0 flex-1">
        <Text type="body" weight="semibold">
          {name}
        </Text>
        <Text type="body" size="xsm" color="secondary">
          {detail}
        </Text>
      </VStack>
      {children}
    </HStack>
  )
}

/**
 * The languages the site serves: Italian is the source and always on;
 * English, French and German switch on and off. The fallback and the address
 * prefixes are fixed, so they are text.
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
    <VStack gap={4}>
      <CmsList label={COPY.localesSection}>
        <LocaleLine
          mark="IT"
          name={COPY.localeNames.it}
          detail={COPY.localeMain}
        >
          <Token label={COPY.localeFixed} />
        </LocaleLine>
        {OPTIONAL_LOCALES.map((locale) => (
          <LocaleLine
            key={locale}
            mark={locale.toUpperCase()}
            name={COPY.localeNames[locale]}
            detail={`/${locale}`}
          >
            <Switch
              label={COPY.localeNames[locale]}
              isLabelHidden
              value={locales[locale]}
              onChange={(isOn) => {
                onChange({ ...locales, [locale]: isOn })
              }}
            />
          </LocaleLine>
        ))}
      </CmsList>
      <Text type="supporting" color="secondary" as="p">
        {COPY.localePrefix}
      </Text>
      <SwitchLine
        title={COPY.keepsPageOnSwitch}
        value={keepsPage}
        onChange={onKeepsPageChange}
      />
      <CmsNotice tone="info" isTopAligned>
        {COPY.missingTranslationRule}
      </CmsNotice>
    </VStack>
  )
}
