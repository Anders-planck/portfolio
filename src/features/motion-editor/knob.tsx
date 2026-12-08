import { Slider } from '@astryxdesign/core/Slider'

export interface Range {
  min: number
  max: number
}

/** One labelled slider of the motion screens, in the unit its `format` writes. */
export function Knob({
  label,
  description,
  value,
  range,
  step,
  format,
  onChange,
}: {
  label: string
  description?: string
  value: number
  range: Range
  step: number
  format: (value: number) => string
  onChange: (value: number) => void
}) {
  return (
    <Slider
      label={label}
      {...(description === undefined ? {} : { description })}
      value={value}
      min={range.min}
      max={range.max}
      step={step}
      valueDisplay="text"
      formatValue={format}
      onChange={(next: number) => {
        onChange(next)
      }}
    />
  )
}
