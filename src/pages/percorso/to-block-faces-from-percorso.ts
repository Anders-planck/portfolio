import { toPlainTextFromRenderedText } from '../../entities/metric/to-plain-text-from-rendered-text'
import type { PercorsoMilestone } from '../../entities/percorso/percorso-query-options'
import type { BlockFace, BlockFaces } from '../../features/block/block-face'

/**
 * The Block's faces, in face order, wear these colours: the mockup's
 * (Percorso), since a step has no project to take a colour from.
 */
const FACE_COLORS: readonly [
  BlockFace['colorToken'],
  BlockFace['colorToken'],
  BlockFace['colorToken'],
  BlockFace['colorToken'],
] = ['surface', 'blue', 'accent', 'yellow']

function toBlockFace(
  colorToken: BlockFace['colorToken'],
  faceNumber: number,
  milestone: PercorsoMilestone | undefined,
  unavailableLabel: string,
): BlockFace {
  const key = `face-${String(faceNumber)}`
  if (milestone === undefined) {
    return { key, label: '', detail: '', colorToken }
  }
  const label = toPlainTextFromRenderedText(
    milestone.faceLabel,
    unavailableLabel,
  )
  return {
    key,
    label:
      label === ''
        ? toPlainTextFromRenderedText(milestone.title, unavailableLabel)
        : label,
    detail: String(milestone.startedOn.year),
    isDetailShown: true,
    colorToken,
  }
}

/**
 * Percorso's Block faces (pure): face n stands for the step mapped to it (the
 * oldest, when two share a face; steps arrive oldest first), with its short
 * name and the year it began. A face with no step stays blank.
 */
export function toBlockFacesFromPercorso(
  milestones: readonly PercorsoMilestone[],
  unavailableLabel: string,
): BlockFaces {
  const [first, second, third, fourth] = FACE_COLORS
  const faceFor = (faceNumber: number) =>
    milestones.find((milestone) => milestone.faceNumber === faceNumber)
  return [
    toBlockFace(first, 1, faceFor(1), unavailableLabel),
    toBlockFace(second, 2, faceFor(2), unavailableLabel),
    toBlockFace(third, 3, faceFor(3), unavailableLabel),
    toBlockFace(fourth, 4, faceFor(4), unavailableLabel),
  ]
}
