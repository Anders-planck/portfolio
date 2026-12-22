import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

function pickStep<Step extends string | number>(
  steps: readonly Step[],
  value: string,
): Step | undefined {
  return steps.find((step) => String(step) === value)
}

/** A choice between a few steps (a theme scale, a list of arrangements). */
export function StepControl<Step extends string | number>({
  label,
  steps,
  value,
  toStepLabel,
  onChange,
}: {
  label: string
  steps: readonly Step[]
  value: Step
  toStepLabel: (step: Step) => string
  onChange: (step: Step) => void
}) {
  return (
    <VStack gap={2}>
      <Text type="label">{label}</Text>
      <SegmentedControl
        label={label}
        value={String(value)}
        onChange={(selected) => {
          const step = pickStep(steps, selected)
          if (step !== undefined) {
            onChange(step)
          }
        }}
      >
        {steps.map((step) => (
          <SegmentedControlItem
            key={step}
            value={String(step)}
            label={toStepLabel(step)}
          />
        ))}
      </SegmentedControl>
    </VStack>
  )
}
