import type { BlockSettings } from './block-settings'

/**
 * The box of each size step, in rem: the Block is a prism with a square
 * section, so a face stands half its width out from the middle and a cap
 * half its height. `SIZE_CLASSES` in `block-shape.tsx` lays out the same
 * boxes in classes (width `w-40` is 10rem, and so on).
 */
export const BLOCK_SIZES_REM: Record<
  BlockSettings['size'],
  { widthRem: number; heightRem: number }
> = {
  compact: { widthRem: 11, heightRem: 17 },
  project: { widthRem: 13, heightRem: 20 },
  small: { widthRem: 10, heightRem: 16 },
  medium: { widthRem: 12, heightRem: 20 },
  large: { widthRem: 14, heightRem: 24 },
}
