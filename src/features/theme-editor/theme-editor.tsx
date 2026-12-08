import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Section } from '@astryxdesign/core/Section'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

import type {
  AppearanceLimits,
  ThemeFields,
} from '../../entities/appearance/appearance-draft'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'

const COPY = CMS_THEME_MESSAGES
const FONT_ROLES = ['heading', 'body', 'code'] as const
const MODES = ['light', 'dark', 'system'] as const

function isMode(value: string): value is ThemeFields['mode'] {
  return MODES.some((mode) => mode === value)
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
    <FormLayout>
      <Section>
        <Heading level={2}>{COPY.scaleSection}</Heading>
        <NumberInput
          label={COPY.base}
          value={theme.basePx}
          min={limits.basePx.min}
          max={limits.basePx.max}
          step={1}
          onChange={(basePx) => {
            edit({ basePx })
          }}
        />
        <NumberInput
          label={COPY.ratio}
          value={theme.ratio}
          min={limits.ratio.min}
          max={limits.ratio.max}
          step={0.05}
          onChange={(ratio) => {
            edit({ ratio })
          }}
        />
      </Section>
      <Section>
        <Heading level={2}>{COPY.fontsSection}</Heading>
        <Text type="supporting" as="p">
          {COPY.fontsHint}
        </Text>
        {FONT_ROLES.map((role) => (
          <TextInput
            key={role}
            label={COPY.fontLabels[role]}
            value={theme.fonts[role]}
            onChange={(value) => {
              editFont(role, value)
            }}
          />
        ))}
      </Section>
      <Section>
        <Heading level={2}>{COPY.shapeSection}</Heading>
        <NumberInput
          label={COPY.radius}
          description={COPY.radiusHint}
          value={theme.radiusMultiplier}
          min={limits.radiusMultiplier.min}
          max={limits.radiusMultiplier.max}
          step={0.1}
          onChange={(radiusMultiplier) => {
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
      </Section>
    </FormLayout>
  )
}
