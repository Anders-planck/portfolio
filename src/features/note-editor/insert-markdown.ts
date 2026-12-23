const LINE_PREFIXES = { h2: '## ', h3: '### ', quote: '> ', list: '- ' }

const BLOCKS = {
  code: (text: string) => `\`\`\`\n${text}\n\`\`\``,
  case: (text: string) => `:::case{title=""}\n${text}\n:::`,
  metric: () => '::metric[etichetta]{key=""}',
  figure: () => '::figure[didascalia]{media=""}',
}

export type MarkdownTool = keyof typeof LINE_PREFIXES | keyof typeof BLOCKS

export const MARKDOWN_TOOLS: readonly MarkdownTool[] = [
  'h2',
  'h3',
  'quote',
  'list',
  'code',
  'case',
  'metric',
  'figure',
]

function isLineTool(tool: MarkdownTool): tool is keyof typeof LINE_PREFIXES {
  return tool in LINE_PREFIXES
}

/**
 * `body` with a tool applied to the selection, and where the caret goes. A
 * line tool prefixes the selected lines; a block stands on its own lines, and
 * never replaces text it cannot hold (a number, an image).
 */
export function insertMarkdown(
  body: string,
  selection: { start: number; end: number },
  tool: MarkdownTool,
): { body: string; caret: number } {
  const { start, end } = selection
  if (isLineTool(tool)) {
    const from = body.slice(0, start).lastIndexOf('\n') + 1
    const next = body.indexOf('\n', end)
    const to = next === -1 ? body.length : next
    const lines = body
      .slice(from, to)
      .split('\n')
      .map((line) => LINE_PREFIXES[tool] + line)
      .join('\n')
    return {
      body: body.slice(0, from) + lines + body.slice(to),
      caret: from + lines.length,
    }
  }
  const holdsText = tool === 'code' || tool === 'case'
  const before = body.slice(0, holdsText ? start : end).replace(/\n+$/, '')
  const after = body.slice(end).replace(/^\n+/, '')
  const opening = before === '' ? '' : `${before}\n\n`
  const block = BLOCKS[tool](body.slice(start, end))
  return {
    body: opening + block + (after === '' ? '' : `\n\n${after}`),
    caret: opening.length + block.length,
  }
}
