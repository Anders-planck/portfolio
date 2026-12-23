import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { HStack } from '@astryxdesign/core/Stack'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { isLocale, type Locale, LOCALES } from '../../shared/i18n/locale'

/** The language of the copy being edited; off while a change is unsaved. */
export function LocaleSwitch({
  locale,
  isDisabled,
  onChange,
  size,
  className,
}: {
  locale: Locale
  isDisabled: boolean
  onChange: (locale: Locale) => void
  size?: 'lg'
  className?: string
}) {
  return (
    // Never narrower than its languages: the header's next action wraps.
    <HStack className="min-w-fit">
      <SegmentedControl
        label={CMS_MESSAGES.locale.label}
        value={locale}
        isDisabled={isDisabled}
        {...(size === undefined ? {} : { size })}
        {...(className === undefined ? {} : { className })}
        onChange={(value) => {
          if (isLocale(value)) {
            onChange(value)
          }
        }}
      >
        {LOCALES.map((entry) => (
          <SegmentedControlItem
            key={entry}
            value={entry}
            label={CMS_MESSAGES.locale.names[entry]}
          />
        ))}
      </SegmentedControl>
    </HStack>
  )
}
