import type { AppearanceLimits } from './appearance-draft'

/** The ranges of Convex's APPEARANCE_LIMITS, which src/ may not import. */
export const APPEARANCE_LIMITS: AppearanceLimits = {
  basePx: { min: 12, max: 24 },
  ratio: { min: 1.05, max: 1.6 },
  radiusMultiplier: { min: 0, max: 3 },
  tempo: { min: 0.75, max: 1.5 },
  entryDistancePx: { min: 0, max: 60 },
  staggerDelayMs: { min: 0, max: 200 },
  lineDelayMs: { min: 0, max: 200 },
  ringInertia: { min: 0.05, max: 0.5 },
  ringDiameterPx: { min: 16, max: 96 },
  linkDiameterPx: { min: 16, max: 128 },
  labelDiameterPx: { min: 48, max: 160 },
  magneticRadiusPx: { min: 60, max: 320 },
  magneticStrength: { min: 0, max: 0.6 },
  magneticTextStrength: { min: 0, max: 0.4 },
  cardTiltPitchDeg: { min: 0, max: 15 },
  cardTiltYawDeg: { min: 0, max: 15 },
  cursorLabelLength: { min: 0, max: 16 },
}
