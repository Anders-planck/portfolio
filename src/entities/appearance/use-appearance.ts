import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createContext, use, useEffect } from 'react'

import { type Appearance, isSameAppearance } from './appearance'
import {
  appearanceCssQueryOptions,
  appearancePreviewQueryOptions,
  appearanceQueryOptions,
} from './appearance-query-options'

/** The preview token of the page on screen; undefined on every other page. */
export const AppearancePreviewContext = createContext<string | undefined>(
  undefined,
)

/**
 * The published params (live) and the last good CSS made from them. When a
 * publish moves the params past the CSS, the CSS is fetched again and the
 * previous one stays meanwhile, so nothing flashes; if that fetch fails, the
 * previous one stays. `css` is undefined only while no CSS was ever made:
 * the page then renders with the built theme. With a preview token, the draft
 * it opens takes their place once it arrives.
 */
export function useAppearance(previewToken = use(AppearancePreviewContext)): {
  appearance: Appearance
  css: string | undefined
} {
  const { data: appearance } = useSuspenseQuery(appearanceQueryOptions())
  const { data: appearanceCss, refetch } = useQuery(appearanceCssQueryOptions())
  const isCssBehind =
    appearanceCss !== undefined &&
    !isSameAppearance(appearanceCss.appearance, appearance)

  // Syncs the CSS with the live params, which Convex pushes.
  useEffect(() => {
    if (isCssBehind) {
      void refetch()
    }
  }, [isCssBehind, appearance, refetch])

  const { data: preview } = useQuery(
    appearancePreviewQueryOptions(previewToken),
  )

  return preview ?? { appearance, css: appearanceCss?.css }
}
