import { Text } from '@astryxdesign/core/Text'
import { Theme } from '@astryxdesign/core/theme'
import { useLayoutEffect, useRef, useState } from 'react'

import {
  PROJECT_COLOR_CLASSES,
  type ProjectColorToken,
} from '../../entities/project/project-color'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { portfolioTheme } from '../../themes/portfolio/portfolioTheme'
import { AA_CONTRAST, contrastRatio } from './contrast'

/** In the boards' order, the one their names are listed in. */
export const COLOR_TOKENS = Object.keys(
  CMS_THEME_MESSAGES.tokens,
) as ProjectColorToken[]

const MODES = ['light', 'dark'] as const

/**
 * Which tokens keep the AA contrast in both modes. Read from hidden grounds
 * themselves, in the site's theme, so it follows what the public sees and not a
 * table that could drift from it. Render `probes` once; a token not read yet is not low.
 */
export function useTokenContrast() {
  const probes = useRef(new Map<string, HTMLElement>())
  const [low, setLow] = useState<ReadonlySet<ProjectColorToken>>(new Set())
  useLayoutEffect(() => {
    const isLow = (token: ProjectColorToken) =>
      MODES.some((mode) => {
        const probe = probes.current.get(`${mode} ${token}`)
        if (probe === undefined) {
          return false
        }
        const style = getComputedStyle(probe)
        const ratio = contrastRatio(style.color, style.backgroundColor)
        return ratio !== null && ratio < AA_CONTRAST
      })
    setLow(new Set(COLOR_TOKENS.filter(isLow)))
  }, [])
  const nodes = MODES.map((mode) => (
    <Theme key={mode} theme={portfolioTheme} mode={mode}>
      {COLOR_TOKENS.map((token) => (
        <Text
          key={token}
          ref={(node: HTMLElement | null) => {
            if (node !== null) {
              probes.current.set(`${mode} ${token}`, node)
            }
          }}
          as="span"
          aria-hidden="true"
          data-probe={token}
          className={`sr-only ${PROJECT_COLOR_CLASSES[token]}`}
        >
          {''}
        </Text>
      ))}
    </Theme>
  ))
  return { low, probes: nodes }
}
