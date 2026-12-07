/**
 * The list with one item moved one place up (-1) or down (+1) (pure): the
 * keyboard reorder of resolution 18, for chapters and projects alike. A move
 * past either end leaves the list as it is.
 */
export function toMovedItems<Item>(
  items: readonly Item[],
  itemIndex: number,
  step: -1 | 1,
): Item[] {
  const target = itemIndex + step
  const moved = items[itemIndex]
  const swapped = items[target]
  if (moved === undefined || swapped === undefined) {
    return [...items]
  }
  return items.map((item, index) => {
    if (index === itemIndex) {
      return swapped
    }
    return index === target ? moved : item
  })
}
