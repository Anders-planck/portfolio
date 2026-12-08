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

/** Reads one card (found by its title) in the page; positions are relative to the card. */
export function readCard(
  page: Page,
  cardSelector: string,
  title: string,
): Promise<CardReading> {
  return page.evaluate(
    ({ selector, heading }) => {
      const card = [...document.querySelectorAll(selector)].find(
        (candidate) =>
          candidate.querySelector('h2')?.textContent?.trim() === heading,
      )
      if (card === undefined) {
        return { texts: [], controls: [] }
      }
      const origin = card.getBoundingClientRect()
      const box = (element: Element) => {
        const rect = element.getBoundingClientRect()
        return {
          left: rect.left - origin.left,
          top: rect.top - origin.top,
          width: rect.width,
          height: rect.height,
        }
      }
      const parse = (color: string) =>
        (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number)
      const luminance = (color: string) => {
        const [red = 0, green = 0, blue = 0] = parse(color).map((channel) => {
          const unit = channel / 255
          return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue
      }
      const backgroundOf = (element: Element): string => {
        let node: Element | null = element
        while (node !== null) {
          const color = getComputedStyle(node).backgroundColor
          if (!color.startsWith('rgba(0, 0, 0, 0')) {
            return color
          }
          node = node.parentElement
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
      const texts = [...card.querySelectorAll('*')].flatMap((element) => {
        const own = [...element.childNodes]
          .filter((node) => node.nodeType === Node.TEXT_NODE)
          .map((node) => node.textContent?.trim() ?? '')
          .join(' ')
          .trim()
        if (own === '' || element.closest('pre, option, select') !== null) {
          return []
        }
        const style = getComputedStyle(element)
        return [
          {
            text: own,
            fontSize: style.fontSize,
            lineHeight: style.lineHeight,
            fontWeight: style.fontWeight,
            role: roleOf(element),
            ...box(element),
          },
        ]
      })
      const controlSelector =
        'input:not([type=hidden]), select, textarea, [role=slider], [role=switch], [role=radiogroup], [role=combobox]'
      const controls = [...card.querySelectorAll(controlSelector)].flatMap(
        (element) => {
          const named =
            element.getAttribute('aria-label') ??
            element.closest('label')?.querySelector('span, div')?.textContent ??
            document.querySelector(`label[for="${element.id}"]`)?.textContent ??
            ''
          return named.trim() === ''
            ? []
            : [{ label: named.trim(), ...box(element) }]
        },
      )
      return { texts, controls }
    },
    { selector: cardSelector, heading: title },
  )
}
