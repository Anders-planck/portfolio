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

/** `true` under AA, `false` keeping it, missing while not read. */
export type TokenContrast = Partial<Record<ProjectColorToken, boolean>>

/**
 * Whether each token is under the AA contrast in either mode. Read from hidden
 * grounds themselves, in the site's theme, so it follows what the public sees
 * and not a table that could drift from it. Render `probes` once; a token
 * without a reading is missing, so nothing is claimed about it.
 */
export function useTokenContrast() {
  const probes = useRef(new Map<string, HTMLElement>())
  const [isLow, setLow] = useState<TokenContrast>({})
  useLayoutEffect(() => {
    const readRatio = (probe: HTMLElement | undefined) => {
      const style = probe && getComputedStyle(probe)
      return style ? contrastRatio(style.color, style.backgroundColor) : null
    }
    const verdicts = COLOR_TOKENS.flatMap<[ProjectColorToken, boolean]>(
      (token) => {
        const ratios = MODES.map((mode) =>
          readRatio(probes.current.get(`${mode} ${token}`)),
        )
        if (ratios.some((ratio) => ratio !== null && ratio < AA_CONTRAST)) {
          return [[token, true]]
        }
        return ratios.includes(null) ? [] : [[token, false]]
      },
    )
    setLow(Object.fromEntries(verdicts))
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
  return { isLow, probes: nodes }
}
