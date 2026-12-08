import type { Page } from '@playwright/test'

/** One line of text on screen: where it is, how it is set. */
export interface Leaf {
  text: string
  left: number
  top: number
  width: number
  height: number
  fontSize: string
  fontWeight: string
  lineHeight: string
  color: string
}

type Property = keyof Omit<Leaf, 'text'>

/**
 * A delta from the mockup that is on purpose: what differs, where the
 * resolution that decides it is in `docs/redesign/PLAN.md`, and why.
 */
export interface AllowedDelta {
  text: string
  properties: Property[]
  resolution: number
  reason: string
}

/** The pixels a text box may sit off the mockup's. */
const GEOMETRY_TOLERANCE = 2
const SIZE_PROPERTIES: Property[] = ['left', 'top', 'width', 'height']
const STYLE_PROPERTIES: Property[] = [
  'fontSize',
  'fontWeight',
  'lineHeight',
  'color',
]

export const ALLOWED_DELTAS: AllowedDelta[] = [
  {
    text: 'Lavori',
    properties: ['left', 'width'],
    resolution: 1,
    reason:
      'the header nav sits in the one TopNav every page shares; Home keeps aria-current off but Lavori carries the mockup emphasis',
  },
  {
    text: 'Note',
    properties: ['left'],
    resolution: 1,
    reason: 'the header nav sits in the one TopNav every page shares',
  },
  {
    text: 'Percorso',
    properties: ['left'],
    resolution: 1,
    reason: 'the header nav sits in the one TopNav every page shares',
  },
  {
    text: 'IT',
    properties: ['left', 'top', 'lineHeight'],
    resolution: 1,
    reason:
      'the language menu shares the header with the CV button, so it is not at the mockup’s edge',
  },
  {
    text: 'Trascina il blocco per girarlo · si ferma sempre su una faccia',
    properties: ['left', 'width'],
    resolution: 3,
    reason:
      'the hint sits under the chapter navigation, whose copy is Convex’s',
  },
]

/** Eyebrows and timeline dates: the line box is the mockup's, not the code type's. */
export const LINE_BOX_DELTA = {
  properties: ['lineHeight'] as Property[],
  resolution: 11,
  reason:
    'the eyebrow is set on the theme line height (24px, the mockup’s strut), the glyphs land on the mockup’s',
}

/** Text in the mockup's frame that the live page has no line for. */
export const ALLOWED_MISSING: { text: RegExp; resolution: number }[] = [
  // The rotation dial's label: the control is the chapter navigation (3).
  { text: /^\d\/4 · /, resolution: 3 },
  { text: /^→ /, resolution: 3 },
]

/** The lines of text on the page, each with its box and its computed style. */
export function readLeaves(page: Page): Promise<Leaf[]> {
  return page.evaluate(() => {
    const round = (value: number) => Math.round(value * 10) / 10
    const leaves: Leaf[] = []
    for (const element of document.querySelectorAll('body *')) {
      const textNode = Array.from(element.childNodes).find(
        (node) =>
          node.nodeType === Node.TEXT_NODE &&
          (node.textContent ?? '').trim() !== '',
      )
      if (
        textNode === undefined ||
        element.getBoundingClientRect().width === 0
      ) {
        continue
      }
      // The Block's faces and slabs are in 3D: their text has no flat box
      // (the pixel diff covers them).
      let ancestor = element.parentElement
      let isIn3d = false
      while (ancestor !== null) {
        isIn3d ||= getComputedStyle(ancestor).transformStyle === 'preserve-3d'
        ancestor = ancestor.parentElement
      }
      if (isIn3d) {
        continue
      }
      const range = document.createRange()
      range.selectNodeContents(textNode)
      const box = range.getBoundingClientRect()
      const style = getComputedStyle(element)
      leaves.push({
        text: element.textContent.trim(),
        left: round(box.left),
        top: round(box.top),
        width: round(box.width),
        height: round(box.height),
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        lineHeight: style.lineHeight,
        color: style.color,
      })
    }
    return leaves
  })
}

function isDifferent(property: Property, mockup: Leaf, live: Leaf): boolean {
  if (SIZE_PROPERTIES.includes(property)) {
    return (
      Math.abs(Number(mockup[property]) - Number(live[property])) >
      GEOMETRY_TOLERANCE
    )
  }
  return mockup[property] !== live[property]
}

/** Lines match on their first words: the hint's tail is the chapter navigation's. */
function toKey(text: string): string {
  return text.slice(0, 28)
}

function isLineBoxDelta(leaf: Leaf): boolean {
  return /^\d{2} \/ |^(\d{4}|[a-z]{3} \d{4}) — /.test(leaf.text)
}

/**
 * What differs between the mockup's lines and the live page's, minus the
 * allow-list: a line is matched to the live line with the same text that is
 * nearest to it. Empty when the live page keeps the mockup's sizes, weights,
 * line heights, colours and (within two pixels) boxes.
 */
export function findUnexpectedDeltas(mockup: Leaf[], live: Leaf[]): string[] {
  const taken = new Set<Leaf>()
  const findings: string[] = []
  for (const expected of mockup) {
    const candidates = live
      .filter(
        (leaf) => !taken.has(leaf) && toKey(leaf.text) === toKey(expected.text),
      )
      .sort(
        (first, second) =>
          Math.abs(first.left - expected.left) +
          Math.abs(first.top - expected.top) -
          (Math.abs(second.left - expected.left) +
            Math.abs(second.top - expected.top)),
      )
    const match = candidates[0]
    if (match === undefined) {
      if (
        !ALLOWED_MISSING.some((missing) => missing.text.test(expected.text))
      ) {
        findings.push(`"${expected.text}" is not on the live page`)
      }
      continue
    }
    taken.add(match)
    const allowed = [
      ...(ALLOWED_DELTAS.find(
        (delta) => toKey(delta.text) === toKey(expected.text),
      )?.properties ?? []),
      ...(isLineBoxDelta(expected) ? LINE_BOX_DELTA.properties : []),
    ]
    for (const property of [...SIZE_PROPERTIES, ...STYLE_PROPERTIES]) {
      if (
        !allowed.includes(property) &&
        isDifferent(property, expected, match)
      ) {
        findings.push(
          `"${expected.text.slice(0, 30)}" ${property}: ${String(expected[property])} -> ${String(match[property])}`,
        )
      }
    }
  }
  return findings
}
