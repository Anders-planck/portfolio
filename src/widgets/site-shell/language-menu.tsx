import {
  DropdownMenu,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@astryxdesign/core/DropdownMenu'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from '@tanstack/react-router'

import { toPathnameOfPageInLocale } from '../../entities/site-settings/localized-address'
import { useSiteSettings } from '../../entities/site-settings/use-site-settings'
import { astryxCatalogQueryOptions } from '../../shared/i18n/astryx-catalog-query-options'
import {
  isLocale,
  type Locale,
  toPathnameInLocale,
} from '../../shared/i18n/locale'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { HEADER_CHIP_CLASSES } from './header-chip'

const PHONE_CHIP_CLASSES =
  'h-11 min-w-11 rounded-md px-0 text-sm font-bold aria-expanded:bg-none'

/** Beside the language the page is in (mockup NotFound). */
const SELECTED_MARK = '✓'

/**
 * Marks a language name with its own language, so a screen reader says
 * "Deutsch" in German. Astryx `Text` takes no `lang`, so it goes on through
 * the ref; the rows render only in the open menu, in the browser.
 */
function markLanguage(element: HTMLElement | null, locale: Locale): void {
  element?.setAttribute('lang', locale)
}

/**
 * The language menu: the same page in another locale, query and anchor
 * kept. Astryx gives the keyboard, Esc and focus return. Opening it fetches
 * the other locales' Astryx words, so the switch does not wait for them.
 */
export function LanguageMenu({
  isPhone = false,
}: {
  /** The square chip of the mobile boards. */
  isPhone?: boolean
}) {
  const locale = useLocale()
  const { language } = useMessages()
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { enabledLocales, slugs, keepsPageOnLanguageSwitch } = useSiteSettings()

  const prefetchOtherLocales = (isOpen: boolean) => {
    if (!isOpen) {
      return
    }
    enabledLocales
      .filter((other) => other !== locale)
      .forEach((other) => {
        // A failed prefetch only means the root loader fetches it again.
        queryClient
          .query(astryxCatalogQueryOptions(other))
          .catch(() => undefined)
      })
  }

  const openLocale = (value: string) => {
    if (!isLocale(value) || value === locale) {
      return
    }
    if (!keepsPageOnLanguageSwitch) {
      void navigate({ href: toPathnameInLocale('/', value) })
      return
    }
    // Query and anchor stay; a project or note takes its address in `value`.
    const anchor = location.hash === '' ? '' : `#${location.hash}`
    void navigate({
      href: `${toPathnameOfPageInLocale(slugs, location.pathname, value)}${location.searchStr}${anchor}`,
    })
  }

  return (
    <DropdownMenu
      button={{
        label: language.menuButtonLabel(language.code),
        children: language.code,
        variant: 'secondary',
        className: isPhone ? PHONE_CHIP_CLASSES : HEADER_CHIP_CLASSES,
      }}
      menuWidth="var(--width-language-menu)"
      // Places the phone's menu (globals.css).
      className={isPhone ? 'phone-language-menu' : ''}
      footer={
        <Text
          type="supporting"
          as="p"
          display="block"
          className="mx-1 -mt-2 mb-1 max-w-60 border-t border-border px-3 pt-2 pb-1"
        >
          {language.menuHint}
        </Text>
      }
      alignment="end"
      hasChevron={false}
      onOpenChange={prefetchOtherLocales}
    >
      <DropdownMenuRadioGroup
        label={language.menuLabel}
        value={locale}
        onChange={openLocale}
      >
        {enabledLocales.map((option) => {
          const optionLanguage = toMessagesFromLocale(option).language
          return (
            <DropdownMenuRadioItem
              key={option}
              value={option}
              className="-mb-0.5 min-h-11 last:mb-0 px-3 py-0 aria-checked:bg-neutral"
              label={
                <Stack direction="horizontal" gap={3} align="center">
                  <Text type="code" size="sm" className="w-6">
                    {optionLanguage.code}
                  </Text>
                  <Text
                    ref={(element) => {
                      markLanguage(element, option)
                    }}
                  >
                    {optionLanguage.name}
                  </Text>
                </Stack>
              }
              endContent={
                <Text weight="bold" aria-hidden="true">
                  {option === locale ? SELECTED_MARK : ''}
                </Text>
              }
            />
          )
        })}
      </DropdownMenuRadioGroup>
    </DropdownMenu>
  )
}
