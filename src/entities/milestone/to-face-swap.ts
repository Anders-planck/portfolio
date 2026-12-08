import { FACE_NUMBERS, type FaceNumber } from './milestone-draft'

/**
 * The step a keyboard move swaps faces with (pure): the neighbour in the
 * list, one place up (-1) or down (+1), or null past either end. The swap
 * is of the face numbers the two steps wear (the server does it), never of
 * list positions, so faces the owner picked by hand stay true.
 */
export function toSwapNeighbour<Row extends { key: string }>(
  rows: readonly Row[],
  rowIndex: number,
  step: -1 | 1,
): Row | null {
  return rows[rowIndex + step] ?? null
}

/**
 * The face a new step starts on (pure): the first no step wears, so no face
 * is shared while one is free; with all four taken, the first again (the
 * Block has four faces).
 */
export function toFreeFaceNumber(
  rows: readonly { faceNumber: FaceNumber }[],
): FaceNumber {
  const worn = new Set(rows.map(({ faceNumber }) => faceNumber))
  return FACE_NUMBERS.find((faceNumber) => !worn.has(faceNumber)) ?? 1
}
