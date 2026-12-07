import type { FaceNumber } from './milestone-draft'

const FACE_COUNT = 4

/**
 * The face of the step at `position` in the list (from 0): the Block has
 * four faces, so a fifth step starts over on the first.
 */
export function toFaceNumberOfPosition(position: number): FaceNumber {
  const faceNumbers = [1, 2, 3, 4] as const
  return faceNumbers[position % FACE_COUNT] ?? 1
}

/**
 * The new faces of the two steps a keyboard move swaps (pure): the step at
 * `rowIndex` goes one place up (-1) or down (+1) the list and the step it
 * passes takes its place; each wears the face of its new position. A move
 * past either end changes nothing.
 */
export function toFaceReassignments(
  rows: readonly { key: string }[],
  rowIndex: number,
  step: -1 | 1,
): { key: string; faceNumber: FaceNumber }[] {
  const moved = rows[rowIndex]
  const passed = rows[rowIndex + step]
  if (moved === undefined || passed === undefined) {
    return []
  }
  return [
    { key: moved.key, faceNumber: toFaceNumberOfPosition(rowIndex + step) },
    { key: passed.key, faceNumber: toFaceNumberOfPosition(rowIndex) },
  ]
}
