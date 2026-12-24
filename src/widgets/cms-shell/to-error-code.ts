/**
 * What the owner can quote: the backend's request when the error came from
 * one, else a short digest of the error (the same error, the same code).
 */
export function toErrorCode(error: unknown) {
  const text = error instanceof Error ? `${error.name}: ${error.message}` : ''
  const requestId = /\[Request ID: ([^\]]+)\]/.exec(text)?.[1]
  if (requestId !== undefined) {
    return requestId
  }
  // FNV-1a over the text: no secret, only a way to tell two errors apart.
  let hash = 0x811c9dc5
  for (const char of text) {
    hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 0x01000193) >>> 0
  }
  const hex = hash.toString(16).padStart(8, '0')
  return `${hex.slice(0, 4)}-${hex.slice(4)}`
}
