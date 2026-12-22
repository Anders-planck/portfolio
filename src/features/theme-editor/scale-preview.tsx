import { Grid } from '@astryxdesign/core/Grid'
import { Text } from '@astryxdesign/core/Text'
import { defineTheme, Theme } from '@astryxdesign/core/theme'
import { VStack } from '@astryxdesign/core/VStack'
import { useMemo } from 'react'

import { toExactFontSizeTokens } from '../../entities/appearance/to-theme-css-from-appearance'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { cmsTheme } from '../../themes/cms/cmsTheme'
import { typeScale } from './type-scale'

const COPY = CMS_THEME_MESSAGES

/** The size and weight of each step's sample, the way the site sets it. */
const STEP_CLASSES: Record<string, string> = {
  '5xl': 'text-(length:--font-size-5xl) font-extrabold',
  '4xl': 'text-(length:--font-size-4xl) font-extrabold',
  '3xl': 'text-(length:--font-size-3xl) font-extrabold',
  xl: 'text-(length:--font-size-xl) font-semibold',
  lg: 'text-(length:--font-size-lg) font-normal',
  base: 'text-(length:--font-size-base) font-normal',
  sm: 'text-(length:--font-size-sm) font-normal',
}

/**
 * The text scale the base and the ratio produce, one row per step in its own
 * size, so a change shows before it is published. Each sample sits in a nested
 * Astryx theme with the owner's sizes, the ones the site gets (no inline
 * style); the rest of the row keeps the CMS's.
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
        extends: cmsTheme,
        // Its own name: the sizes must not reach the rest of the CMS.
        name: 'cms-scale-preview',
        tokens: toExactFontSizeTokens(basePx, ratio),
      }),
    [basePx, ratio],
  )
  return (
    <VStack gap={3}>
      {typeScale(basePx, ratio).map(({ step, rem, role }) => (
        <Grid
          key={step}
          columns={1}
          gap={3}
          className="grid-cols-(--cms-scale-columns) items-baseline border-b border-border py-2"
        >
          <Text type="code" as="span">
            {step}
          </Text>
          <Text type="code" color="secondary" as="span">
            {rem}
          </Text>
          <Theme theme={theme}>
            <Text
              as="span"
              className={`block truncate leading-(--cms-sample-leading) ${STEP_CLASSES[step] ?? ''}`}
            >
              {role}
            </Text>
          </Theme>
        </Grid>
      ))}
      <Text type="supporting" as="p">
        {COPY.scaleNote}
      </Text>
    </VStack>
  )
}
