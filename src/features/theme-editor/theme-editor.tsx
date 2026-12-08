import { Grid } from '@astryxdesign/core/Grid'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { Slider } from '@astryxdesign/core/Slider'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

import type {
  AppearanceLimits,
  ThemeFields,
} from '../../entities/appearance/appearance-draft'
import { CmsCard } from '../../shared/cms-page/cms-card'
import { CmsSplit } from '../../shared/cms-page/cms-split'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { ProjectColorsEditor } from './project-colors-editor'
import { ScalePreview } from './scale-preview'

const COPY = CMS_THEME_MESSAGES
const FONT_ROLES = ['heading', 'body', 'code'] as const
const MODES = ['light', 'dark', 'system'] as const

function isMode(value: string): value is ThemeFields['mode'] {
  return MODES.some((mode) => mode === value)
}

interface CardProps {
  theme: ThemeFields
  limits: AppearanceLimits
  edit: (change: Partial<ThemeFields>) => void
}

function ScaleCard({ theme, limits, edit }: CardProps) {
  return (
    <CmsCard title={COPY.scaleSection}>
      <Grid columns={2} gap={4}>
        <Slider
          label={COPY.base}
          value={theme.basePx}
          min={limits.basePx.min}
          max={limits.basePx.max}
          step={1}
          valueDisplay="text"
          formatValue={COPY.baseValue}
          onChange={(basePx: number) => {
            edit({ basePx })
          }}
        />
        <Slider
          label={COPY.ratio}
          value={theme.ratio}
          min={limits.ratio.min}
          max={limits.ratio.max}
          step={0.01}
          valueDisplay="text"
          formatValue={COPY.ratioValue}
          onChange={(ratio: number) => {
            edit({ ratio })
          }}
        />
      </Grid>
      <ScalePreview basePx={theme.basePx} ratio={theme.ratio} />
    </CmsCard>
  )
}

function FontsCard({
  fonts,
  onChange,
}: {
  fonts: ThemeFields['fonts']
  onChange: (role: keyof ThemeFields['fonts'], value: string) => void
}) {
  return (
    <CmsCard title={COPY.fontsSection}>
      <Grid columns={3} gap={4}>
        {FONT_ROLES.map((role) => (
          <TextInput
            key={role}
            label={COPY.fontLabels[role]}
            value={fonts[role]}
            onChange={(value) => {
              onChange(role, value)
            }}
          />
        ))}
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
  limits,
  onChange,
}: {
  initialTheme: ThemeFields
  limits: AppearanceLimits
  onChange: (theme: ThemeFields) => void
}) {
  const [theme, setTheme] = useState(initialTheme)
  const edit = (change: Partial<ThemeFields>) => {
    const next = { ...theme, ...change }
    setTheme(next)
    onChange(next)
  }
  const editFont = (role: keyof ThemeFields['fonts'], value: string) => {
    edit({ fonts: { ...theme.fonts, [role]: value } })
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
            <Slider
              label={COPY.radius}
              description={COPY.radiusHint}
              value={theme.radiusMultiplier}
              min={limits.radiusMultiplier.min}
              max={limits.radiusMultiplier.max}
              step={0.1}
              valueDisplay="text"
              formatValue={COPY.radiusValue}
              onChange={(radiusMultiplier: number) => {
                edit({ radiusMultiplier })
              }}
            />
            <SegmentedControl
              label={COPY.mode}
              value={theme.mode}
              onChange={(value) => {
                if (isMode(value)) {
                  edit({ mode: value })
                }
              }}
            >
              {MODES.map((mode) => (
                <SegmentedControlItem
                  key={mode}
                  value={mode}
                  label={COPY.modes[mode]}
                />
              ))}
            </SegmentedControl>
          </CmsCard>
        </>
      }
    />
  )
}
