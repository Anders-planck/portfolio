import type { ReadyHome } from '../../entities/home/home-query-options'
import { toPlainTextFromRenderedText } from '../../entities/metric/to-plain-text-from-rendered-text'
import type { BlockFace, BlockFaces } from '../../features/block/block-face'

/**
 * Home's faces as the Block takes them (pure): the discipline as the label,
 * the year as the detail, the project's colour as its colour. Null unless the
 * scene has exactly four faces (the CMS always saves four).
 */
export function toBlockFacesFromHome(
  faces: ReadyHome['faces'],
  unavailableLabel: string,
): BlockFaces | null {
  const blockFaces = faces.map((face): BlockFace => ({
    key: face.key,
    label: toPlainTextFromRenderedText(face.label, unavailableLabel),
    detail: String(face.year),
    colorToken: face.colorToken,
  }))
  const [first, second, third, fourth, ...extra] = blockFaces
  if (
    first === undefined ||
    second === undefined ||
    third === undefined ||
    fourth === undefined ||
    extra.length > 0
  ) {
    return null
  }
  return [first, second, third, fourth]
}
