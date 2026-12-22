/** "Open source · A-Cube", as mockups Lavori and ProgettoView write a kind. */
export function toProjectKindLabel(
  kindLabel: string,
  organization: string,
): string {
  return [kindLabel, organization].filter((part) => part !== '').join(' · ')
}
