import type { Page } from '@playwright/test'

/** Scrolls the live page to a progress through its Stage. */
export async function scrollToProgress(page: Page, progress: number) {
  await page.evaluate((target) => {
    const sections = Array.from(document.querySelectorAll('section[id]'))
    const first = sections[0]
    if (first === undefined) {
      throw new Error('the Stage has no chapters')
    }
    const stageHeight = sections.reduce(
      (sum, section) => sum + section.getBoundingClientRect().height,
      0,
    )
    const stageTop = first.getBoundingClientRect().top + window.scrollY
    window.scrollTo(0, stageTop + target * (stageHeight - window.innerHeight))
  }, progress)
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve()
          })
        })
      }),
  )
}

/** The text of what is written in the chapter text and on the faces, in reading order. */
export function readLiveCopy(page: Page) {
  return page.evaluate(() => {
    const leaves = (root: Element) =>
      Array.from(root.querySelectorAll('*'))
        .filter(
          (element) =>
            (element.getClientRects()[0]?.width ?? 0) > 2 &&
            Array.from(element.childNodes).some(
              (node) =>
                node.nodeType === Node.TEXT_NODE &&
                (node.textContent ?? '').trim() !== '',
            ),
        )
        .map((element) => element.textContent)
    const column = document.querySelector('section[data-active="true"]')
    const block = document.querySelector('[role="group"][aria-describedby]')
    const slots = Array.from(block?.firstElementChild?.children ?? []).slice(
      0,
      5,
    )
    return {
      column: column === null ? [] : leaves(column),
      faces: slots.map((slot) => leaves(slot)),
    }
  })
}

/** Writes the live copy into the mockup, leaf by leaf (same order, same count). */
export async function syncCopy(
  mockup: Page,
  copy: { column: string[]; faces: string[][] },
) {
  return mockup.evaluate(({ column, faces }) => {
    const leavesOf = (root: Element) =>
      Array.from(root.querySelectorAll('*')).filter(
        (element) =>
          (element.getClientRects()[0]?.width ?? 0) > 2 &&
          Array.from(element.childNodes).some(
            (node) =>
              node.nodeType === Node.TEXT_NODE &&
              (node.textContent ?? '').trim() !== '',
          ),
      )
    const write = (targets: Element[], texts: string[]) => {
      if (targets.length !== texts.length) {
        return `${String(targets.length)} in the mockup, ${String(texts.length)} live`
      }
      targets.forEach((target, index) => {
        const textNode = Array.from(target.childNodes).find(
          (node) => node.nodeType === Node.TEXT_NODE,
        )
        if (textNode !== undefined) {
          textNode.textContent = texts[index] ?? ''
        }
      })
      return undefined
    }
    const problems: string[] = []
    const columnRoot = document.querySelector(
      'div[style*="left: 6rem"][style*="top: 8.5rem"]',
    )
    const columnProblem =
      columnRoot === null
        ? 'no text column'
        : write(leavesOf(columnRoot), column)
    if (columnProblem !== undefined) {
      problems.push(`text column: ${columnProblem}`)
    }
    Array.from(document.querySelectorAll('a.face')).forEach((face, index) => {
      const faceProblem = write(leavesOf(face), faces[index] ?? [])
      if (faceProblem !== undefined && (faces[index] ?? []).length > 0) {
        problems.push(`face ${String(index)}: ${faceProblem}`)
      }
    })
    return problems
  }, copy)
}
