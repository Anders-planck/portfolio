import type { SiteSettingsFields } from '../../entities/site-settings/site-settings-draft'

type MenuItem = SiteSettingsFields['menu'][number]

/** The menu with `section` moved to index `to`, the others keeping their order. */
export function toMenuMovedTo(
  menu: readonly MenuItem[],
  section: string,
  to: number,
): MenuItem[] {
  const moved = menu.find((item) => item.section === section)
  if (moved === undefined) {
    return [...menu]
  }
  const rest = menu.filter((item) => item.section !== section)
  return [...rest.slice(0, to), moved, ...rest.slice(to)]
}
