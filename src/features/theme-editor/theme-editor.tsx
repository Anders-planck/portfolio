import { Grid } from '@astryxdesign/core/Grid'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useState } from 'react'

import type { ThemeFields } from '../../entities/appearance/appearance-draft'
import { FONT_CHOICES } from '../../entities/appearance/to-fonts-href'
import { toRadiusTokens } from '../../entities/appearance/to-theme-css-from-appearance'
import { CmsCard } from '../../shared/cms-page/cms-card'
import { CmsSplit } from '../../shared/cms-page/cms-split'
import { RangeField } from '../../shared/cms-page/range-field'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { portfolioTheme } from '../../themes/portfolio/portfolioTheme'
import { ProjectColorsEditor } from './project-colors-editor'
import { ScalePreview } from './scale-preview'

const COPY = CMS_THEME_MESSAGES
const MODES = ['light', 'dark', 'system'] as const

function isMode(value: string): value is ThemeFields['mode'] {
  return MODES.some((mode) => mode === value)
}

function toRadiusHint(multiplier: number) {
  const radii = toRadiusTokens(portfolioTheme, multiplier)
  return COPY.radiusHint(
    radii['--radius-inner'] ?? '',
    radii['--radius-element'] ?? '',
    radii['--radius-container'] ?? '',
  )
}

function ModeField({
  mode,
  onChange,
}: {
  mode: ThemeFields['mode']
  onChange: (mode: ThemeFields['mode']) => void
}) {
  return (
    <VStack gap={1}>
      <Text weight="semibold" aria-hidden>
        {COPY.mode}
      </Text>
      <SegmentedControl
        label={COPY.mode}
        // The track spans the card; the items keep their own width.
        className="w-full"
        value={mode}
        onChange={(value) => {
          if (isMode(value)) {
            onChange(value)
          }
        }}
      >
        {MODES.map((entry) => (
          <SegmentedControlItem
            key={entry}
            value={entry}
            label={COPY.modes[entry]}
          />
        ))}
      </SegmentedControl>
    </VStack>
  )
}

/** The ranges of the sliders in cms-tema. */
const MOCKUP_RANGES = {
  basePx: { min: 12, max: 20 },
  ratio: { min: 1.1, max: 1.5 },
  radiusMultiplier: { min: 0.5, max: 2 },
}

/**
 * A slider's range: the mockup's, widened to a saved value beyond it, so what
 * may be published is never moved by opening the editor.
 */
function toSliderRange(key: keyof typeof MOCKUP_RANGES, saved: number) {
  const { min, max } = MOCKUP_RANGES[key]
  return { min: Math.min(min, saved), max: Math.max(max, saved) }
}

interface CardProps {
  theme: ThemeFields
  limits: Record<keyof typeof MOCKUP_RANGES, { min: number; max: number }>
  edit: (change: Partial<ThemeFields>) => void
}

function ScaleCard({ theme, limits, edit }: CardProps) {
  return (
    <CmsCard title={COPY.scaleSection}>
      <Grid columns={1} gap={4} className="cms-split:grid-cols-2">
        <RangeField
          label={COPY.base}
          value={theme.basePx}
          min={limits.basePx.min}
          max={limits.basePx.max}
          step={1}
          format={COPY.baseValue}
          onChange={(basePx) => {
            edit({ basePx })
          }}
        />
        <RangeField
          label={COPY.ratio}
          value={theme.ratio}
          min={limits.ratio.min}
          max={limits.ratio.max}
          step={0.01}
          format={COPY.ratioValue}
          onChange={(ratio) => {
            edit({ ratio })
          }}
        />
      </Grid>
      <ScalePreview basePx={theme.basePx} ratio={theme.ratio} />
    </CmsCard>
  )
}

/** The listed families, plus the saved one when it is not among them. */
function toFontOptions(listed: readonly { family: string }[], saved: string) {
  const families = listed.map(({ family }) => family)
  return (families.includes(saved) ? families : [saved, ...families]).map(
    (family) => ({ value: family, label: family }),
  )
}

function FontsCard({
  fonts,
  onChange,
}: {
  fonts: ThemeFields['fonts']
  onChange: (change: Partial<ThemeFields['fonts']>) => void
}) {
  return (
    <CmsCard title={COPY.fontsSection}>
      <Grid columns={1} gap={4} className="cms-split:grid-cols-2">
        <Selector
          label={COPY.fontLabels.text}
          value={fonts.heading}
          options={toFontOptions(FONT_CHOICES.text, fonts.heading)}
          onChange={(family) => {
            onChange({ heading: family, body: family })
          }}
        />
        <Selector
          label={COPY.fontLabels.code}
          value={fonts.code}
          options={toFontOptions(FONT_CHOICES.code, fonts.code)}
          onChange={(family) => {
            onChange({ code: family })
          }}
        />
      </Grid>
      <Text type="supporting" as="p">
        {COPY.fontsHint}
      </Text>
    </CmsCard>
  )
}

/**
 * Tema e tipografia (cms-tema): the stored theme params, never generated
 * code (resolution 20). It owns the values being typed (LEN-05) and hands
 * each change to `onChange` with the whole theme, which the autosave saves.
 * A font that is not a plain family name is saved and blocks publishing.
 */
export function ThemeEditor({
  initialTheme,
  onChange,
}: {
  initialTheme: ThemeFields
  onChange: (theme: ThemeFields) => void
}) {
  const [theme, setTheme] = useState(initialTheme)
  const limits = {
    basePx: toSliderRange('basePx', initialTheme.basePx),
    ratio: toSliderRange('ratio', initialTheme.ratio),
    radiusMultiplier: toSliderRange(
      'radiusMultiplier',
      initialTheme.radiusMultiplier,
    ),
  }
  const edit = (change: Partial<ThemeFields>) => {
    const next = { ...theme, ...change }
    setTheme(next)
    onChange(next)
  }
  const editFont = (change: Partial<ThemeFields['fonts']>) => {
    edit({ fonts: { ...theme.fonts, ...change } })
  }

  return (
    <CmsSplit
      wide={
        <>
          <ScaleCard theme={theme} limits={limits} edit={edit} />
          <FontsCard fonts={theme.fonts} onChange={editFont} />
        </>
      }
      narrow={
        <>
          <ProjectColorsEditor />
          <CmsCard title={COPY.shapeSection}>
            <RangeField
              label={COPY.radius}
              description={toRadiusHint(theme.radiusMultiplier)}
              value={theme.radiusMultiplier}
              min={limits.radiusMultiplier.min}
              max={limits.radiusMultiplier.max}
              step={0.1}
              format={COPY.radiusValue}
              onChange={(radiusMultiplier) => {
                edit({ radiusMultiplier })
              }}
            />
            <ModeField
              mode={theme.mode}
              onChange={(mode) => {
                edit({ mode })
              }}
            />
          </CmsCard>
        </>
      }
    />
  )
}
