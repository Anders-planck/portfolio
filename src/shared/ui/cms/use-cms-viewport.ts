import { useMediaQuery } from '@astryxdesign/core/hooks'

/** At and under 820px the CMS is a phone: menu page, bottom sheets. */
export function useIsPhoneCms() {
  return useMediaQuery('(max-width: 820px)')
}

/** At and under 1100px (phones too) rows wrap and an open panel goes under the screen. */
export function useIsNarrowCms() {
  return useMediaQuery('(max-width: 1100px)')
}
