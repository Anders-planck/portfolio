import { VStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'

import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { Knob } from './knob'
import type { MotionSectionProps } from './motion-section'

const COPY = CMS_MOTION_MESSAGES

const ENTRY_SWITCHES = [
  { field: 'titleLines', label: COPY.entryTitleLines },
  { field: 'staggeredLists', label: COPY.entryStaggeredLists },
  { field: 'readingBar', label: COPY.entryReadingBar },
  { field: 'tocFollowsScroll', label: COPY.entryTocFollows },
] as const

/** How titles and lists come in. */
export function EntryPanel({ motion, limits, edit }: MotionSectionProps) {
  return (
    <>
      <Knob
        label={COPY.entryDistance}
        value={motion.entryDistancePx}
        range={limits.entryDistancePx}
        step={1}
        format={COPY.pxValue}
        onChange={(entryDistancePx) => {
          edit({ entryDistancePx })
        }}
      />
      <Knob
        label={COPY.stagger}
        value={motion.staggerDelayMs}
        range={limits.staggerDelayMs}
        step={1}
        format={COPY.msValue}
        onChange={(staggerDelayMs) => {
          edit({ staggerDelayMs })
        }}
      />
      <Knob
        label={COPY.lineDelay}
        value={motion.lineDelayMs}
        range={limits.lineDelayMs}
        step={1}
        format={COPY.msValue}
        onChange={(lineDelayMs) => {
          edit({ lineDelayMs })
        }}
      />
      <CmsBox>
        {/* The boards space these wider than the box's own gap. */}
        <VStack gap={3} className="w-full">
          {ENTRY_SWITCHES.map(({ field, label }) => (
            <Switch
              key={field}
              // Rows stand 36px apart: a taller touch area would overlap the
              // next one, so theirs is as high as the row.
              className="min-h-6 py-0 pointer-coarse:**:[input]:-top-1.5! pointer-coarse:**:[input]:h-9 pointer-coarse:**:[input]:-translate-x-1/2 pointer-coarse:**:[input]:transform-none!"
              label={label}
              labelPosition="start"
              labelSpacing="spread"
              value={motion.entries[field]}
              onChange={(isOn) => {
                edit({ entries: { ...motion.entries, [field]: isOn } })
              }}
            />
          ))}
        </VStack>
      </CmsBox>
    </>
  )
}
