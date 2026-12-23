import type { Page } from '@playwright/test'

/**
 * The assistant's boxes written into the boards, in their own markup, for the
 * screens whose boards draw one box or none.
 */

export interface AiBox {
  /** The board's label of the field the box follows. */
  after: string
  hint?: string
  modes: readonly string[]
}

const AI_FOOTNOTE =
  'Non aggiunge numeri: se servono, li prende dalle Fonti. Ogni modifica resta in bozza finché non pubblichi.'
const SPARKLE =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z"/></svg>'

/**
 * Writes the boxes in the boards' own markup, after their fields, in place of
 * the one the board draws unless that one is kept.
 */
export async function writeAiBoxes(
  mockup: Page,
  boxes: readonly AiBox[],
  { isDrawnKept = false } = {},
) {
  await mockup.evaluate(
    ({ list, isKept, footnote, sparkle }) => {
      for (const drawn of document.querySelectorAll('.dr section.grey')) {
        if (!isKept && drawn.textContent.includes('Assistente AI')) {
          drawn.remove()
        }
      }
      const small = (text: string) => `<p class="k" >${text}</p>`
      for (const { after, hint, modes } of list) {
        const buttons = modes
          .map(
            (mode) =>
              `<button class="btn" style="background:#fff">${sparkle.replace('width="18" height="18"', 'width="16" height="16"')}${mode}</button>`,
          )
          .join('')
        const field = [...document.querySelectorAll('.dr label.f')].find(
          (label) => label.querySelector('span')?.textContent === after,
        )
        field?.insertAdjacentHTML(
          'afterend',
          `<section class="grey" style="gap:10px"><div class="spl"><span style="display:flex;gap:8px;align-items:center;font-weight:600">${sparkle}Assistente AI</span><span class="k">propone · decidi tu</span></div>${hint === undefined ? '' : small(hint)}<div style="display:flex;flex-wrap:wrap;gap:8px">${buttons}</div>${small(footnote)}</section>`,
        )
      }
    },
    {
      list: boxes,
      isKept: isDrawnKept,
      footnote: AI_FOOTNOTE,
      sparkle: SPARKLE,
    },
  )
}

/**
 * The assistant shows the text it starts from, what the run cost, the other
 * requests and the month's budget: written around the proposal the board draws.
 */
export async function writeProposal(
  mockup: Page,
  { before, modes }: { before: string; modes: readonly string[] },
) {
  await mockup.evaluate(
    ({ current, list, footnote, sparkle }) => {
      const box = [...document.querySelectorAll('.dr section.grey')].find(
        (section) => section.textContent.includes('Proposta'),
      )
      const proposal = [...(box?.querySelectorAll('*') ?? [])].find(
        (element) => element.textContent.trim() === 'Proposta',
      )
      if (!box || !proposal) {
        throw new Error('The board has no proposal')
      }
      const add = (parent: Element, tag: string, text: string, of = 'k') => {
        const element = document.createElement(tag)
        element.className = of
        element.textContent = text
        parent.append(element)
        return element
      }
      // Two lines that belong together sit 4px apart, as on the screen.
      const pair = (first: string, second: string) => {
        const group = document.createElement('div')
        group.setAttribute(
          'style',
          'display:flex;flex-direction:column;gap:4px',
        )
        add(group, 'p', first)
        add(group, 'p', second)
        return group
      }
      // An empty field shows a dash, with nothing to strike out.
      const shown = pair('Testo attuale', current || '—')
      if (current) {
        const struck = shown.lastElementChild as HTMLElement
        struck.style.textDecoration = 'line-through'
      }
      proposal.before(shown)
      box.append(
        pair(
          'Proposta pronta: decidi tu.',
          'sonnet-5-5 · costo stimato 0,002 USD',
        ),
      )
      const requests = add(box, 'div', '', '')
      requests.setAttribute('style', 'display:flex;flex-wrap:wrap;gap:8px')
      for (const mode of list) {
        const button = add(requests, 'button', '', 'btn')
        button.style.background = '#fff'
        // The buttons' icon is the small one.
        button.innerHTML = sparkle.replaceAll('"18"', '"16"') + mode
      }
      box.append(pair(footnote, 'Questo mese 0,00 USD su 10,00 USD'))
    },
    { current: before, list: modes, footnote: AI_FOOTNOTE, sparkle: SPARKLE },
  )
}
