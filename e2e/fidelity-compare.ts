import type {
  CardReading,
  ControlReading,
  TextReading,
} from './fidelity-elements'

/** A control's box may differ from the mockup's by this much (px) on any side or size. */
export const GEOMETRY_TOLERANCE = 2

const TEXT_STYLES = ['fontSize', 'lineHeight', 'fontWeight', 'role'] as const
const BOX_PARTS = ['left', 'top', 'width', 'height'] as const

/** One way a live card differs from its mockup, named so an allow-list can cite it. */
export interface Delta {
  id: string
  detail: string
}

function normalise(text: string): string {
  return text.replace(/\s+/g, ' ').trim().toLowerCase()
}

function findText(texts: readonly TextReading[], wanted: string) {
  return texts.find((entry) => normalise(entry.text) === normalise(wanted))
}

function compareTexts(
  mockup: readonly TextReading[],
  live: readonly TextReading[],
): Delta[] {
  return mockup.flatMap((expected) => {
    const found = findText(live, expected.text)
    if (found === undefined) {
      return [
        {
          id: `missing-text|${normalise(expected.text)}`,
          detail: `"${expected.text}" is in the mockup and not on the screen`,
        },
      ]
    }
    return TEXT_STYLES.filter((style) => found[style] !== expected[style]).map(
      (style) => ({
        id: `text-style|${normalise(expected.text)}|${style}`,
        detail: `"${expected.text}" ${style}: ${found[style]} (mockup ${expected[style]})`,
      }),
    )
  })
}

function findControl(controls: readonly ControlReading[], wanted: string) {
  return controls.find((entry) => normalise(entry.label) === normalise(wanted))
}

function compareControls(
  mockup: readonly ControlReading[],
  live: readonly ControlReading[],
): Delta[] {
  return mockup.flatMap((expected) => {
    const found = findControl(live, expected.label)
    if (found === undefined) {
      return [
        {
          id: `missing-control|${normalise(expected.label)}`,
          detail: `control "${expected.label}" is in the mockup and not on the screen`,
        },
      ]
    }
    return BOX_PARTS.filter(
      (part) => Math.abs(found[part] - expected[part]) > GEOMETRY_TOLERANCE,
    ).map((part) => ({
      id: `control-box|${normalise(expected.label)}|${part}`,
      detail: `control "${expected.label}" ${part}: ${String(found[part])} (mockup ${String(expected[part])})`,
    }))
  })
}

/**
 * Every difference between a live card and its mockup: a text or control the
 * mockup has and the screen lacks, a text typed differently (size, line
 * height, weight, colour role) and a control more than the tolerance away
 * from its place or size. Elements only the screen has are not compared:
 * they are what a resolution added, and the card's ink diff shows them.
 */
export function compareCards(mockup: CardReading, live: CardReading): Delta[] {
  return [
    ...compareTexts(mockup.texts, live.texts),
    ...compareControls(mockup.controls, live.controls),
  ]
}
