/**
 * JSON with the keys of every object in sorted order (pure), so two values
 * that hold the same data write the same text whatever order their keys were
 * stored in. Used to tell whether a draft differs from the live version.
 */
export function toStableJson(value: unknown): string {
  return JSON.stringify(value, (_key: string, entry: unknown) =>
    isPlainObject(entry)
      ? Object.fromEntries(
          Object.entries(entry).sort(([first], [second]) =>
            first.localeCompare(second),
          ),
        )
      : entry,
  )
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
