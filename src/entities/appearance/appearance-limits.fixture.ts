import type { AppearanceLimits } from './appearance-draft'

/** The ranges of Convex's APPEARANCE_LIMITS, which src/ may not import. */
export const APPEARANCE_LIMITS: AppearanceLimits = {
  basePx: { min: 12, max: 20 },
  ratio: { min: 1.1, max: 1.5 },
  radiusMultiplier: { min: 0.5, max: 2 },
  tempo: { min: 0.75, max: 1.5 },
  entryDistancePx: { min: 0, max: 120 },
  staggerDelayMs: { min: 0, max: 300 },
  lineDelayMs: { min: 0, max: 300 },
  ringInertia: { min: 0.05, max: 1 },
  ringDiameterPx: { min: 16, max: 96 },
  linkDiameterPx: { min: 16, max: 128 },
  labelDiameterPx: { min: 48, max: 160 },
  magneticRadiusPx: { min: 0, max: 400 },
  magneticStrength: { min: 0, max: 1 },
  cardTiltPitchDeg: { min: 0, max: 20 },
  cardTiltYawDeg: { min: 0, max: 20 },
  cursorLabelLength: { min: 0, max: 16 },
}
