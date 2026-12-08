import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'

import {
  PROJECT_COLOR_CLASSES,
  type ProjectColorToken,
} from '../../entities/project/project-color'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { AA_CONTRAST, contrastRatio } from './contrast'

const COPY = CMS_THEME_MESSAGES

/**
 * The swatch of a project colour and whether its text on it keeps the AA
 * contrast. The reading is taken from the swatch itself, so it follows the
 * theme in force (light or dark) and not a table that could drift from it.
 */
export function ProjectColorBadge({
  token,
  children,
}: {
  token: ProjectColorToken
  /** What sits between the swatch and the reading: the control that picks the token. */
  children?: ReactNode
}) {
  const swatch = useRef<HTMLSpanElement>(null)
  const [isReadable, setIsReadable] = useState<boolean | null>(null)

  useLayoutEffect(() => {
    if (swatch.current === null) {
      return
    }
    const style = getComputedStyle(swatch.current)
    const ratio = contrastRatio(style.color, style.backgroundColor)
    setIsReadable(ratio === null ? null : ratio >= AA_CONTRAST)
  }, [token])

  return (
    <HStack gap={2}>
      <Text
        ref={swatch}
        as="span"
        aria-hidden="true"
        className={`size-6 shrink-0 rounded-full border border-border ${PROJECT_COLOR_CLASSES[token]}`}
      >
        {' '}
      </Text>
      {children}
      {isReadable !== null && (
        <Token
          size="sm"
          color={isReadable ? 'green' : 'red'}
          label={isReadable ? COPY.contrastOk : COPY.contrastLow}
        />
      )}
    </HStack>
  )
}
