import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import {
  PROJECT_COLOR_CLASSES,
  type ProjectColorToken,
} from '../../entities/project/project-color'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'

/** The swatches in the order the boards draw them. */
const SWATCHES: readonly ProjectColorToken[] = [
  'surface',
  'blue',
  'accent',
  'orange',
  'yellow',
  'teal',
  'purple',
  'gray',
]

const SWATCH =
  'size-11 min-w-11 rounded-full border border-emphasized p-0 aria-pressed:outline-2 aria-pressed:outline-offset-3 aria-pressed:outline-primary'

/**
 * One of the project colours, as round swatches. `others` are the choices
 * that are not a colour of their own, written out under them.
 */
export function ColorChoice<Other extends string>({
  label,
  value,
  others = [],
  onChange,
}: {
  label: string
  value: Other | ProjectColorToken
  others?: readonly { value: Other; label: string }[]
  onChange: (value: Other | ProjectColorToken) => void
}) {
  return (
    <VStack gap={1.5} role="group" aria-label={label}>
      <Text type="body" size="sm" weight="semibold">
        {label}
      </Text>
      <HStack gap={2} wrap="wrap">
        {SWATCHES.map((swatch) => (
          <Button
            key={swatch}
            isIconOnly
            icon={null}
            className={`${SWATCH} ${PROJECT_COLOR_CLASSES[swatch]}`}
            label={CMS_PROJECT_MESSAGES.colors[swatch]}
            aria-pressed={value === swatch}
            onClick={() => {
              onChange(swatch)
            }}
          />
        ))}
      </HStack>
      {others.length > 0 && (
        <HStack gap={2} wrap="wrap">
          {others.map((other) => (
            <Button
              key={other.value}
              className="aria-pressed:outline-2 aria-pressed:outline-primary"
              label={other.label}
              aria-pressed={value === other.value}
              onClick={() => {
                onChange(other.value)
              }}
            />
          ))}
        </HStack>
      )}
    </VStack>
  )
}
