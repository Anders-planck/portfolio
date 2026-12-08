import { Grid } from '@astryxdesign/core/Grid'
import { Text } from '@astryxdesign/core/Text'
import { defineTheme, Theme } from '@astryxdesign/core/theme'
import { VStack } from '@astryxdesign/core/VStack'
import { useMemo } from 'react'

import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { portfolioTheme } from '../../themes/portfolio/portfolioTheme'
import { typeScale } from './type-scale'

const COPY = CMS_THEME_MESSAGES

/** How each step is set: an Astryx text type, or a size within the body type. */
const STEP_TEXT: Record<
  string,
  {
    type: 'body' | 'display-1' | 'display-2' | 'display-3'
    size?: 'xl' | 'lg' | 'sm'
  }
> = {
  '5xl': { type: 'display-1' },
  '4xl': { type: 'display-2' },
  '3xl': { type: 'display-3' },
  xl: { type: 'body', size: 'xl' },
  lg: { type: 'body', size: 'lg' },
  base: { type: 'body' },
  sm: { type: 'body', size: 'sm' },
}

/** The steps from this one up are set in bold, the way the site sets its headings. */
const BOLD_STEPS = new Set(['5xl', '4xl', '3xl', 'xl'])

/**
 * The text scale the base and the ratio produce, one row per step in its own
 * size, so a change shows before it is published. The rows sit in a nested
 * Astryx theme that extends the site's with the owner's base and ratio, so
 * each sample takes its size from the theme's own scale (no inline style).
 */
export function ScalePreview({
  basePx,
  ratio,
}: {
  basePx: number
  ratio: number
}) {
  const theme = useMemo(
    () =>
      defineTheme({
        extends: portfolioTheme,
        name: portfolioTheme.name,
        typography: { scale: { base: basePx, ratio } },
      }),
    [basePx, ratio],
  )
  return (
    <VStack gap={2}>
      <Theme theme={theme}>
        <VStack gap={2}>
          {typeScale(basePx, ratio).map(({ step, rem, role }) => (
            <Grid key={step} columns={4} gap={4}>
              <Text type="code" as="span">
                {step}
              </Text>
              <Text type="code" as="span">
                {rem}
              </Text>
              <Text
                as="span"
                {...STEP_TEXT[step]}
                weight={BOLD_STEPS.has(step) ? 'bold' : 'normal'}
                className="col-span-2 truncate"
              >
                {role}
              </Text>
            </Grid>
          ))}
        </VStack>
      </Theme>
      <Text type="supporting" as="p">
        {COPY.scaleNote}
      </Text>
    </VStack>
  )
}
