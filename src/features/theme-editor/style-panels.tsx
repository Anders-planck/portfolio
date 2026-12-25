import { HStack } from '@astryxdesign/core/HStack'
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { Selector } from '@astryxdesign/core/Selector'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'

import type { ThemeFields } from '../../entities/appearance/appearance-draft'
import { FONT_CHOICES } from '../../entities/appearance/to-fonts-href'
import { toRadiusTokens } from '../../entities/appearance/to-theme-css-from-appearance'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsList } from '../../shared/ui/cms/cms-list'
import { RangeField } from '../../shared/ui/cms/range-field'
import { portfolioTheme } from '../../themes/portfolio/portfolioTheme'
import { toRatioMax } from './phone-title-fit'
import { typeScale } from './type-scale'
import type { PhoneTitleReading } from './use-widest-phone-title'

const COPY = CMS_THEME_MESSAGES
const MODES = ['light', 'dark', 'system'] as const

/** The ranges of the board's sliders. */
const BOARD_RANGES = {
  basePx: { min: 12, max: 20 },
  ratio: { min: 1.1, max: 1.5 },
  radiusMultiplier: { min: 0.5, max: 2 },
}

/**
 * A slider's range: the board's, widened to a saved value beyond it, so what
 * may be published is never moved by opening the editor.
 */
export function toSliderRange(key: keyof typeof BOARD_RANGES, saved: number) {
  const { min, max } = BOARD_RANGES[key]
  return { min: Math.min(min, saved), max: Math.max(max, saved) }
}

export interface StylePanelProps {
  theme: ThemeFields
  /** Each slider's range, set when the editor opened. */
  limits: Record<keyof typeof BOARD_RANGES, { min: number; max: number }>
  /** The widest word the phone shows at 5xl, as far as it is measured. */
  phoneTitle: PhoneTitleReading
  edit: (change: Partial<ThemeFields>) => void
}

/** What the ratio slider says under it: its range, or why it stops there. */
function toRatioDescription({
  phoneTitle,
  theme,
  range,
  ratioMax,
}: {
  phoneTitle: PhoneTitleReading
  theme: ThemeFields
  range: { min: number; max: number }
  ratioMax: number
}) {
  if (phoneTitle.kind === 'failed') {
    return COPY.scaleUnmeasured(range.min, range.max)
  }
  const isStoppedByLayout = ratioMax < range.max && theme.ratio >= ratioMax
  return phoneTitle.kind === 'measured' &&
    phoneTitle.widest !== null &&
    isStoppedByLayout
    ? COPY.scaleLimit(theme.basePx, ratioMax, phoneTitle.widest.word)
    : COPY.range(range.min, ratioMax)
}

export function ScalePanel({
  theme,
  limits,
  phoneTitle,
  edit,
}: StylePanelProps) {
  const { basePx, ratio } = limits
  const widest = phoneTitle.kind === 'measured' ? phoneTitle.widest : null
  // The ratio stops where the widest 5xl title would overflow the phone.
  const toMax = (base: number) =>
    widest === null ? ratio.max : toRatioMax(base, widest.widthEm, ratio)
  const ratioMax = toMax(theme.basePx)
  return (
    <>
      <RangeField
        label={COPY.base}
        value={theme.basePx}
        min={basePx.min}
        max={basePx.max}
        step={1}
        format={COPY.px}
        description={COPY.range(basePx.min, basePx.max)}
        onChange={(value) => {
          edit({ basePx: value, ratio: Math.min(theme.ratio, toMax(value)) })
        }}
      />
      <RangeField
        label={COPY.ratio}
        value={theme.ratio}
        min={ratio.min}
        max={ratioMax}
        step={0.01}
        format={COPY.ratioValue}
        description={toRatioDescription({
          phoneTitle,
          theme,
          range: ratio,
          ratioMax,
        })}
        onChange={(value) => {
          edit({ ratio: value })
        }}
      />
      <CmsList label={COPY.scale}>
        {typeScale(theme.basePx, theme.ratio).map(({ step, role, px }) => (
          <HStack
            as="li"
            key={step}
            align="center"
            justify="between"
            gap={3}
            className="bg-surface min-h-10.5 px-3.5 py-2"
          >
            <Text type="body" weight="semibold">
              {role}
            </Text>
            <Text type="code">{COPY.px(px)}</Text>
          </HStack>
        ))}
      </CmsList>
    </>
  )
}

/** The listed families, plus the saved one when it is not among them. */
function toFamilies(listed: readonly { family: string }[], saved: string) {
  const families = listed.map(({ family }) => family)
  return families.includes(saved) ? families : [saved, ...families]
}

export function FontPanel({ theme: { fonts }, edit }: StylePanelProps) {
  return (
    <>
      <RadioList
        label={COPY.fontLabels.text}
        // The boards' bordered list of rows.
        controlClassName="gap-0 overflow-hidden rounded-lg border border-border"
        value={fonts.heading}
        onChange={(family) => {
          edit({ fonts: { ...fonts, heading: family, body: family } })
        }}
      >
        {toFamilies(FONT_CHOICES.text, fonts.heading).map((family) => (
          <RadioListItem
            key={family}
            value={family}
            aria-label={family}
            className="min-h-14.5 gap-3.5 border-b border-(--color-text-primary)/8 px-3.5 py-2.25 last:border-b-0"
            label={
              // The family's own face, where it is installed: a value, not a style.
              <Text
                size="xl"
                weight="semibold"
                style={{ fontFamily: `'${family}', var(--font-family-body)` }}
              >
                {family}
              </Text>
            }
          />
        ))}
      </RadioList>
      <VStack>
        <Selector
          // Where the faces come from: said where the list is read out.
          label={COPY.fontLabels.code}
          value={fonts.code}
          options={toFamilies(FONT_CHOICES.code, fonts.code).map((family) => ({
            value: family,
            label: family,
          }))}
          onChange={(code) => {
            edit({ fonts: { ...fonts, code } })
          }}
        />
      </VStack>
    </>
  )
}

export function ShapePanel({ theme, limits, edit }: StylePanelProps) {
  const range = limits.radiusMultiplier
  const radii = toRadiusTokens(portfolioTheme, theme.radiusMultiplier)
  const corners = [
    radii['--radius-inner'] ?? '',
    radii['--radius-element'] ?? '',
    radii['--radius-container'] ?? '',
  ] as const
  return (
    <>
      <RangeField
        label={COPY.radius}
        value={theme.radiusMultiplier}
        min={range.min}
        max={range.max}
        step={0.1}
        format={COPY.radiusValue}
        description={COPY.range(range.min, range.max)}
        onChange={(radiusMultiplier) => {
          edit({ radiusMultiplier })
        }}
      />
      <HStack
        gap={2}
        className="gap-2.5"
        role="img"
        aria-label={COPY.radiusSample(...corners)}
      >
        {corners.map((radius, index) => (
          <VStack
            // Three fixed corners, told apart by their place.
            key={index}
            className="bg-muted h-18 flex-1"
            // The multiplier's own result: a value, not a style.
            style={{ borderRadius: radius }}
          />
        ))}
      </HStack>
      <VStack gap={1.5}>
        <Text type="body" size="sm" weight="semibold" aria-hidden>
          {COPY.mode}
        </Text>
        <SegmentedControl
          label={COPY.mode}
          className="w-full"
          value={theme.mode}
          onChange={(value) => {
            const mode = MODES.find((entry) => entry === value)
            if (mode !== undefined) {
              edit({ mode })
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
      </VStack>
    </>
  )
}
