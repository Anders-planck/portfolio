import type { Page } from '@playwright/test'

/**
 * What a card holds, read the same way from a mockup and from the live
 * screen: every piece of text with its type values and where it sits in the
 * card, and every labelled control with its box. The two readings are matched
 * by their text or label, so a missing, moved or restyled element shows up as
 * a named difference.
 */

export interface TextReading {
  text: string
  fontSize: string
  lineHeight: string
  fontWeight: string
  /** How strongly the text stands out from what it sits on: primary, secondary or muted. */
  role: 'primary' | 'secondary' | 'muted'
  left: number
  top: number
  width: number
  height: number
}

export interface ControlReading {
  label: string
  left: number
  top: number
  width: number
  height: number
}

export interface CardReading {
  texts: TextReading[]
  controls: ControlReading[]
}

/** The selectors that find one card and its controls on a side. */
export interface CardSelectors {
  card: string
  controls: string
}

export const MOCKUP_CARD_SELECTORS: CardSelectors = {
  card: '.card',
  controls:
    'input:not([type=hidden]), select, textarea, .seg, .swatch, .toggle, [role=group]',
}

export const LIVE_CARD_SELECTORS: CardSelectors = {
  card: '.astryx-card',
  controls:
    'input:not([type=hidden]), select, textarea, [role=slider], [role=switch], [role=radiogroup], [role=combobox], [role=group]',
}

/** The text pieces of a card: own text, type values, colour role and box. */
async function readTexts(
  page: Page,
  selectors: CardSelectors,
  title: string,
): Promise<TextReading[]> {
  return page.evaluate(
    ({ cardSelector, heading }) => {
      const card = [...document.querySelectorAll(cardSelector)].find(
        (candidate) =>
          candidate.querySelector('h2')?.textContent.trim() === heading,
      )
      if (card === undefined) {
        return []
      }
      const origin = card.getBoundingClientRect()
      const luminance = (color: string) => {
        const [lr = 0, lg = 0, lb = 0] = (color.match(/[\d.]+/g) ?? [])
          .slice(0, 3)
          .map((channel) => {
            const unit = Number(channel) / 255
            return unit <= 0.03928
              ? unit / 12.92
              : ((unit + 0.055) / 1.055) ** 2.4
          })
        return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
      }
      const backgroundOf = (element: Element): string => {
        for (
          let node: Element | null = element;
          node;
          node = node.parentElement
        ) {
          const color = getComputedStyle(node).backgroundColor
          if (!color.startsWith('rgba(0, 0, 0, 0')) {
            return color
          }
        }
        return 'rgb(255, 255, 255)'
      }
      const roleOf = (element: Element) => {
        const text = luminance(getComputedStyle(element).color)
        const back = luminance(backgroundOf(element))
        const contrast =
          (Math.max(text, back) + 0.05) / (Math.min(text, back) + 0.05)
        if (contrast >= 12) {
          return 'primary' as const
        }
        return contrast >= 4.5 ? ('secondary' as const) : ('muted' as const)
      }
      return [...card.querySelectorAll('*')].flatMap((element) => {
        const own = [...element.childNodes]
          .filter((node) => node.nodeType === Node.TEXT_NODE)
          .map((node) => node.textContent ?? '')
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim()
        const isHidden = element.closest(
          'pre, option, select, svg, [aria-hidden=true]',
        )
        if (own === '' || isHidden !== null) {
          return []
        }
        const style = getComputedStyle(element)
        const rect = element.getBoundingClientRect()
        return [
          {
            text: own,
            fontSize: style.fontSize,
            lineHeight: style.lineHeight,
            fontWeight: style.fontWeight,
            role: roleOf(element),
            left: Math.round(rect.left - origin.left),
            top: Math.round(rect.top - origin.top),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          },
        ]
      })
    },
    { cardSelector: selectors.card, heading: title },
  )
}

/** The labelled controls of a card with their boxes. */
async function readControls(
  page: Page,
  selectors: CardSelectors,
  title: string,
): Promise<ControlReading[]> {
  return page.evaluate(
    ({ cardSelector, controlSelector, heading }) => {
      const card = [...document.querySelectorAll(cardSelector)].find(
        (candidate) =>
          candidate.querySelector('h2')?.textContent.trim() === heading,
      )
      if (card === undefined) {
        return []
      }
      const origin = card.getBoundingClientRect()
      const labelOf = (element: Element): string => {
        const aria = element.getAttribute('aria-label')
        if (aria !== null && aria !== '') {
          return aria
        }
        const named = (element.getAttribute('aria-labelledby') ?? '')
          .split(' ')
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ')
          .trim()
        if (named !== '') {
          return named
        }
        const holder = element.closest('label, .field')
        if (holder === null) {
          return ''
        }
        const clone = holder.cloneNode(true) as Element
        clone
          .querySelectorAll('input, select, .seg, .mono, .help, .toggle')
          .forEach((part) => {
            part.remove()
          })
        return clone.textContent.replace(/\s+/g, ' ').trim()
      }
      return [...card.querySelectorAll(controlSelector)].flatMap((element) => {
        const label = labelOf(element)
        const rect = element.getBoundingClientRect()
        return label === ''
          ? []
          : [
              {
                label,
                left: Math.round(rect.left - origin.left),
                top: Math.round(rect.top - origin.top),
                width: Math.round(rect.width),
                height: Math.round(rect.height),
              },
            ]
      })
    },
    {
      cardSelector: selectors.card,
      controlSelector: selectors.controls,
      heading: title,
    },
  )
}

/** Reads one card (found by its title) in the page; positions are relative to the card. */
export async function readCard(
  page: Page,
  selectors: CardSelectors,
  title: string,
): Promise<CardReading> {
  return {
    texts: await readTexts(page, selectors, title),
    controls: await readControls(page, selectors, title),
  }
}
