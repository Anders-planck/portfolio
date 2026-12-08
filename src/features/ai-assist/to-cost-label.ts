/** USD with the digits a run costs: a proposal costs fractions of one. */
const COST_FORMAT = new Intl.NumberFormat('it-IT', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 4,
})

export function toCostLabel(usd: number) {
  return COST_FORMAT.format(usd)
}
