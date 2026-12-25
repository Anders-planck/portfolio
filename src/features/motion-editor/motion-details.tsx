import type { ReactNode } from 'react'

import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { AccessibilityPanel } from './accessibility-panel'
import type { LabelHold } from './cursor-labels'
import { CursorPanel } from './cursor-panel'
import { EntryPanel } from './entry-panel'
import { MagnetPanel } from './magnet-panel'
import type { MotionSectionProps } from './motion-section'

const COPY = CMS_MOTION_MESSAGES

export type DetailKey = 'entries' | 'cursor' | 'magnet' | 'accessibility'

/** One of the site's own details: its row and its panel. */
interface MotionDetail {
  key: DetailKey
  mark: string
  title: string
  /** The name on the buttons that step to it. */
  short: string
  subtitle: string
  summary: string
  body: ReactNode
}

export function toDetails(
  section: MotionSectionProps,
  labelHold: LabelHold,
): MotionDetail[] {
  const { entryDistancePx, staggerDelayMs, magnetic, cardTilt } = section.motion
  return [
    {
      key: 'entries',
      mark: '↑',
      title: COPY.entrySection,
      short: COPY.entrySection,
      subtitle: COPY.entryHint,
      summary: COPY.entrySummary(
        COPY.pxValue(entryDistancePx),
        COPY.msValue(staggerDelayMs),
      ),
      body: <EntryPanel {...section} />,
    },
    {
      key: 'cursor',
      mark: '◉',
      title: COPY.cursorSection,
      short: COPY.cursorSection,
      subtitle: COPY.cursorSubtitle,
      summary: COPY.cursorSummary,
      body: <CursorPanel {...section} labelHold={labelHold} />,
    },
    {
      key: 'magnet',
      mark: '∩',
      title: COPY.magneticSection,
      short: COPY.magneticShort,
      subtitle: COPY.magneticSubtitle,
      summary: [
        COPY.pxValue(magnetic.radiusPx),
        COPY.strengthValue(magnetic.strength),
        COPY.tiltValues(
          COPY.degValue(cardTilt.pitchDeg),
          COPY.degValue(cardTilt.yawDeg),
        ),
      ].join(' · '),
      body: <MagnetPanel {...section} />,
    },
    {
      key: 'accessibility',
      mark: '✓',
      title: COPY.accessibilitySection,
      short: COPY.accessibilitySection,
      subtitle: COPY.accessibilitySubtitle,
      summary: COPY.accessibilitySummary,
      body: <AccessibilityPanel />,
    },
  ]
}
