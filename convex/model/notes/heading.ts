import { parseAttributes } from './directive'
import { parseInline } from './inline'

/** `## Title {toc="Short name" numbered="true"}`, never a `{{m:…}}`. */
const HEADING_ATTRIBUTES = /\s+\{(?!\{)((?:\s*(?:toc|numbered)="[^"]*")+)\s*\}$/

/** The short name a heading or a case gives the Outline, when it has one. */
export function toOutlineName(toc: string | undefined) {
  return toc === undefined ? {} : { toc: parseInline(toc) }
}

/** A heading line as a block; its anchor comes from the title alone. */
export function readHeading(
  issueAnchor: (title: string) => string,
  index: number,
  [, hashes = '', text = '']: RegExpExecArray,
) {
  const match = HEADING_ATTRIBUTES.exec(text)
  const attributes = parseAttributes(match?.[1] ?? '')
  const title = match === null ? text : text.slice(0, match.index)
  const level: 2 | 3 = hashes.length <= 2 ? 2 : 3
  return {
    block: {
      kind: 'heading' as const,
      level,
      id: issueAnchor(title),
      inlines: parseInline(title),
      ...toOutlineName(attributes?.get('toc')),
      ...(attributes?.get('numbered') === 'true' ? { isNumbered: true } : {}),
    },
    next: index + 1,
  }
}
