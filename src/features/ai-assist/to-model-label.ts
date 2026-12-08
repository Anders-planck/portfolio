/** The model's name without the vendor prefix, for the line under a proposal. */
export function toModelLabel(model: string) {
  return model.replace(/^claude-/, '')
}
