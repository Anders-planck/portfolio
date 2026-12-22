import { Stack } from '@astryxdesign/core/Stack'

/** The thin line along the top edge that fills as the note is read (mockup Nota). */
export function ReadingBar({
  label,
  percent,
}: {
  label: string
  percent: number
}) {
  return (
    <Stack
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="fixed inset-x-0 top-0 z-30 h-0.75"
    >
      <Stack
        width={`${String(percent)}%`}
        height="100%"
        className="bg-accent-bg"
      >
        {null}
      </Stack>
    </Stack>
  )
}
