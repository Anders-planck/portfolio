import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'

/** One step of the text scale: its name, size and what it is used for. */
export interface ScaleStep {
  step: string
  rem: string
  role: string
}

/** The steps shown, from the largest, with the power of the ratio each one sits at. */
const STEPS = [
  { step: '5xl', power: 6 },
  { step: '4xl', power: 5 },
  { step: '3xl', power: 4 },
  { step: 'xl', power: 2 },
  { step: 'lg', power: 1 },
  { step: 'base', power: 0 },
  { step: 'sm', power: -1 },
] as const

const REM_PX = 16

/** Formats a size in rem with up to three decimals and no trailing zeros. */
function toRem(value: number): string {
  return `${String(Number(value.toFixed(3)))}rem`
}

/** The text scale a base size and a ratio produce, as the site's theme reads them. */
export function typeScale(basePx: number, ratio: number): ScaleStep[] {
  return STEPS.map(({ step, power }) => ({
    step,
    role: CMS_THEME_MESSAGES.scaleRoles[step],
    rem: toRem((basePx / REM_PX) * ratio ** power),
  }))
}
