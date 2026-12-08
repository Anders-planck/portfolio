/**
 * The differences from the mockups that are known and decided, each citing
 * the ticket or resolution that makes it so. The key is
 * `screen|card|delta id` as `fidelity.spec.ts` prints it; a difference that
 * is not here fails the spec, so nothing new gets in unseen. An entry goes
 * when the difference is fixed.
 */
export const ALLOWED_DELTAS: Record<string, string> = {}
