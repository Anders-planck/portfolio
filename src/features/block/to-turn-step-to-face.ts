import { BLOCK_FACE_COUNT } from './block-face'

/**
 * How many faces the Block turns to bring `faceIndex` to the front from
 * `frontFaceIndex`, the short way round: -1, 0, 1 or 2 (the face opposite
 * is two either way; it goes forward).
 */
export function toTurnStepToFace(
  frontFaceIndex: number,
  faceIndex: number,
): number {
  const forward =
    (((faceIndex - frontFaceIndex) % BLOCK_FACE_COUNT) + BLOCK_FACE_COUNT) %
    BLOCK_FACE_COUNT
  return forward > BLOCK_FACE_COUNT / 2 ? forward - BLOCK_FACE_COUNT : forward
}
