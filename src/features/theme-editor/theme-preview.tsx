import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { defineTheme, Theme } from '@astryxdesign/core/theme'
import { VStack } from '@astryxdesign/core/VStack'
import { useMemo } from 'react'

import { toExactFontSizeTokens } from '../../entities/appearance/to-theme-css-from-appearance'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { cmsTheme } from '../../themes/cms/cms'
import { type ScaleStep, typeScale } from './type-scale'

const COPY = CMS_THEME_MESSAGES

/** The size and weight of each step's sample, the way the site sets it. */
const STEP_CLASSES: Record<string, string> = {
  // Never past a quarter of the card: a long word stays whole on a phone.
  '5xl':
    'text-[length:min(var(--font-size-5xl),25cqw)] font-extrabold leading-tight tracking-tight',
  '4xl':
    'text-(length:--font-size-4xl) font-extrabold leading-tight tracking-tight',
  '3xl': 'text-(length:--font-size-3xl) font-extrabold leading-tight',
  xl: 'text-(length:--font-size-xl) font-semibold leading-tight',
  lg: 'text-(length:--font-size-lg) font-semibold leading-snug',
  base: 'text-(length:--font-size-base) font-normal leading-normal',
  sm: 'text-(length:--font-size-sm) font-normal leading-normal',
}

/**
 * The text scale the base and the ratio produce, one row per step in its own
 * size, so a change shows before it is published. Each sample sits in a nested
 * Astryx theme with the owner's sizes, the ones the site gets (no inline
 * style); the rest of the row keeps the CMS's.
 */
export function ThemePreview({
  basePx,
  ratio,
}: {
  basePx: number
  ratio: number
}) {
  const theme = useMemo(() => {
    const tokens = toExactFontSizeTokens(basePx, ratio)
    return defineTheme({
      extends: cmsTheme,
      // Its own name: the sizes must not reach the rest of the CMS.
      name: 'cms-scale-preview',
      tokens,
      // A finger has a scale of its own in the CMS; the sizes on show are the
      // site's, the same on every pointer (ADR 0010).
      adaptations: {
        rules: [
          {
            when: { pointer: 'coarse', width: { below: 'lg' } },
            value: { tokens },
          },
        ],
      },
    })
  }, [basePx, ratio])
  return (
    <CmsBox>
      <VStack gap={3} className="w-full flex-1">
        <Heading
          level={3}
          accessibilityLevel={2}
          // The preview is not the CMS's own scale: said where it is read out.
          aria-description={COPY.scaleNote}
        >
          {COPY.preview}
        </Heading>
        <VStack
          gap={3}
          className="bg-surface @container flex-1 rounded-lg border border-border p-4.5"
        >
          {typeScale(basePx, ratio).map((step) => (
            <Sample key={step.step} theme={theme} step={step} />
          ))}
          <HStack gap={2} align="center" wrap="wrap" className="mt-1.5">
            <Button variant="primary" label={COPY.sampleButton} />
            <Button label={COPY.sampleSecondary} />
            <Text
              type="body"
              size="xsm"
              weight="semibold"
              className="text-on-info-muted rounded-full bg-(--color-info-pill) px-2.25 py-0.5 leading-normal"
            >
              {COPY.sampleTag}
            </Text>
          </HStack>
        </VStack>
      </VStack>
    </CmsBox>
  )
}

function Sample({
  theme,
  step: { step, role, px },
}: {
  theme: ReturnType<typeof defineTheme>
  step: ScaleStep
}) {
  return (
    <Grid
      columns={1}
      gap={2}
      className="gap-2.5 grid-cols-[minmax(0,1fr)_auto] items-baseline border-b border-(--color-background-muted) pb-2.5"
    >
      <Theme theme={theme}>
        <Text as="span" className={`break-words ${STEP_CLASSES[step] ?? ''}`}>
          {role}
        </Text>
      </Theme>
      <Text type="code" color="secondary" as="span">
        {String(px)}
      </Text>
    </Grid>
  )
}
