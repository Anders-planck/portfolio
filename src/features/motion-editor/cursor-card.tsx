import { Switch } from '@astryxdesign/core/Switch'

import type {
  AppearanceLimits,
  MotionFields,
} from '../../entities/appearance/appearance-draft'
import { CmsCard } from '../../shared/cms-page/cms-card'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CursorLabelsTable } from './cursor-labels-table'
import { Knob } from './knob'

const COPY = CMS_MOTION_MESSAGES

/** The cursor: whether it is drawn, how the ring follows, what it says where, with the size of the ring there. */
export function CursorCard({
  motion,
  limits,
  edit,
}: {
  motion: MotionFields
  limits: AppearanceLimits
  edit: (change: Partial<MotionFields>) => void
}) {
  const { cursor } = motion
  const editCursor = (change: Partial<MotionFields['cursor']>) => {
    edit({ cursor: { ...cursor, ...change } })
  }
  return (
    <CmsCard title={COPY.cursorSection}>
      <Switch
        label={COPY.cursorEnabled}
        description={COPY.cursorHint}
        value={cursor.isEnabled}
        onChange={(isEnabled) => {
          editCursor({ isEnabled })
        }}
      />
      <Knob
        label={COPY.ringInertia}
        description={COPY.ringInertiaHint}
        value={cursor.ringInertia}
        range={limits.ringInertia}
        step={0.01}
        format={COPY.inertiaValue}
        onChange={(ringInertia) => {
          editCursor({ ringInertia })
        }}
      />
      <CursorLabelsTable
        motion={motion}
        limits={limits}
        onChange={(cursorLabels) => {
          edit({ cursorLabels })
        }}
      />
    </CmsCard>
  )
}
