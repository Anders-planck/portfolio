import type {
  AppearanceLimits,
  MotionFields,
} from '../../entities/appearance/appearance-draft'

/** What every part of the motion screen reads and changes. */
export interface MotionSectionProps {
  motion: MotionFields
  limits: AppearanceLimits
  edit: (change: Partial<MotionFields>) => void
}
