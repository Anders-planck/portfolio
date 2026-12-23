import { Slider } from '@astryxdesign/core/Slider'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

/**
 * A labelled slider as the CMS mockups draw it (`.range`): the label and the
 * current value on one row, the track under them, the help under that. Astryx
 * puts the value beside the track, so the row is composed here and the
 * slider keeps its label for assistive technology only.
 */
export function RangeField({
  label,
  description,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string
  description?: string
  value: number
  min: number
  max: number
  step: number
  format: (value: number) => string
  onChange: (value: number) => void
}) {
  return (
    <VStack gap={1.5}>
      <HStack justify="between" align="center">
        <Text size="sm" weight="semibold" aria-hidden>
          {label}
        </Text>
        <Text type="code" weight="semibold">
          {format(value)}
        </Text>
      </HStack>
      {/* 44px to a finger, in the 24px the boards give the track. */}
      <VStack className="pointer-coarse:[&_.astryx-slider-control]:-my-2.5 pointer-coarse:[&_.astryx-slider-control]:h-11">
        <Slider
          label={label}
          isLabelHidden
          value={value}
          min={min}
          max={max}
          step={step}
          valueDisplay="none"
          formatValue={format}
          onChange={(next: number) => {
            onChange(next)
          }}
        />
      </VStack>
      {description !== undefined && (
        <Text type="body" size="xsm" color="secondary" as="p">
          {description}
        </Text>
      )}
    </VStack>
  )
}
