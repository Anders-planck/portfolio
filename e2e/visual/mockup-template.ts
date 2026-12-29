/**
 * Renders a mockup of `docs/redesign/design/*.dc.html` as plain HTML, without
 * the design-component runtime (`support.js`, which the repository does not
 * hold). A mockup is a template (`{{holes}}`, `<sc-if>`, `<sc-for>`) and a
 * `Component` class whose `renderVals()` gives the holes their values from its
 * state. This reads the template and the class, sets the state the caller
 * names (the scroll progress), and fills the holes once: a still frame.
 * Events and refs are dropped; the frame is for pixels, not for clicks.
 */

import { runInNewContext } from 'node:vm'

type Scope = Readonly<Record<string, unknown>>

/** What a mockup's `Component` needs from `DCLogic`: props and `setState`. */
interface MockupComponent {
  state: Record<string, unknown>
  renderVals: () => Scope
}

type MockupComponentClass = new (props: object) => MockupComponent

/** `new Image()` in a mockup's script: the frame loads nothing. */
class PreloadedImage {
  src = ''
}

export interface MockupParts {
  /** The `<style>` blocks of the mockup's `<helmet>`. */
  styles: string
  /** The markup of its `<x-dc>`, with the holes still in it. */
  template: string
  componentSource: string
}

const HOLE = /\{\{\s*([\w.]+)\s*\}\}/g
const HELMET = /<helmet>([\s\S]*?)<\/helmet>/
const X_DC = /<x-dc>([\s\S]*?)<\/x-dc>/
const STYLE_BLOCKS = /<style>[\s\S]*?<\/style>/g
const COMPONENT_SCRIPT =
  /<script type="text\/x-dc" data-dc-script[^>]*>([\s\S]*?)<\/script>/
/** Event handlers and refs hold functions: they mean nothing in a still frame. */
const BEHAVIOUR_ATTRIBUTE = /\s(?:on[A-Z]\w*|ref)="\{\{[^"]*\}\}"/g
const CONTROL_TAG = /<(\/?)sc-(if|for)\b([^>]*)>/g

function toErrorMessage(source: string, problem: string): string {
  return `${problem} in a mockup: ${source.slice(0, 60)}`
}

export function readMockupParts(source: string): MockupParts {
  const helmet = HELMET.exec(source)?.[1]
  const dc = X_DC.exec(source)?.[1]
  const componentSource = COMPONENT_SCRIPT.exec(source)?.[1]
  if (
    helmet === undefined ||
    dc === undefined ||
    componentSource === undefined
  ) {
    throw new Error(toErrorMessage(source, 'helmet, x-dc or component missing'))
  }
  return {
    styles: (helmet.match(STYLE_BLOCKS) ?? []).join('\n'),
    template: dc.replace(BEHAVIOUR_ATTRIBUTE, ''),
    componentSource,
  }
}

/** Builds the mockup's component, with the state of the frame laid over its own. */
export function createMockupComponent(
  componentSource: string,
  state: Record<string, unknown>,
  props: Record<string, unknown> = {},
): MockupComponent {
  class DCLogic {
    props: object
    state: Record<string, unknown> = {}
    constructor(props: object) {
      this.props = props
    }
    setState(partial: Record<string, unknown>) {
      Object.assign(this.state, partial)
    }
  }
  const build = runInNewContext(
    `(DCLogic) => {\n${componentSource}\nreturn Component\n}`,
    // A mockup may warm the portrait's strips; the frame draws no image.
    { Image: PreloadedImage },
  ) as (base: typeof DCLogic) => MockupComponentClass
  const component = new (build(DCLogic))(props)
  Object.assign(component.state, state)
  return component
}

function readPath(path: string, scope: Scope): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (value, key) =>
        typeof value === 'object' && value !== null
          ? (value as Scope)[key]
          : undefined,
      scope,
    )
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function fillHoles(markup: string, scope: Scope): string {
  return markup.replace(HOLE, (_hole, path: string) => {
    const value = readPath(path, scope)
    return typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
      ? escapeHtml(String(value))
      : ''
  })
}

interface ControlBlock {
  tag: 'if' | 'for'
  attributes: string
  inner: string
  /** Where the block ends in the markup, after its closing tag. */
  end: number
}

/** The block opened by the control tag at `open`, with its balanced end. */
function readControlBlock(
  markup: string,
  open: RegExpExecArray,
): ControlBlock | undefined {
  const tag = open[2] === 'if' ? 'if' : 'for'
  const innerStart = open.index + open[0].length
  let depth = 1
  const tags = new RegExp(CONTROL_TAG.source, 'g')
  tags.lastIndex = innerStart
  for (let next = tags.exec(markup); next !== null; next = tags.exec(markup)) {
    depth += next[1] === '/' ? -1 : 1
    if (depth === 0) {
      return {
        tag,
        attributes: open[3] ?? '',
        inner: markup.slice(innerStart, next.index),
        end: next.index + next[0].length,
      }
    }
  }
  return undefined
}

function readAttribute(attributes: string, name: string): string {
  return new RegExp(`${name}="([^"]*)"`).exec(attributes)?.[1] ?? ''
}

function expandBlock(block: ControlBlock, scope: Scope): string {
  const hole = /\{\{\s*([\w.]+)\s*\}\}/.exec(
    readAttribute(block.attributes, 'value') +
      readAttribute(block.attributes, 'list'),
  )
  const value = hole?.[1] === undefined ? undefined : readPath(hole[1], scope)
  if (block.tag === 'if') {
    return value === true ? expandTemplate(block.inner, scope) : ''
  }
  const as = readAttribute(block.attributes, 'as')
  return (Array.isArray(value) ? (value as unknown[]) : [])
    .map((item) => expandTemplate(block.inner, { ...scope, [as]: item }))
    .join('')
}

/** `markup` with its control blocks expanded and its holes filled. */
export function expandTemplate(markup: string, scope: Scope): string {
  const tags = new RegExp(CONTROL_TAG.source, 'g')
  let output = ''
  let cursor = 0
  for (let open = tags.exec(markup); open !== null; open = tags.exec(markup)) {
    if (open[1] === '/' || open.index < cursor) {
      continue
    }
    const block = readControlBlock(markup, open)
    if (block === undefined) {
      throw new Error(
        toErrorMessage(markup.slice(open.index), 'unclosed block'),
      )
    }
    output += fillHoles(markup.slice(cursor, open.index), scope)
    output += expandBlock(block, scope)
    cursor = block.end
    tags.lastIndex = block.end
  }
  return output + fillHoles(markup.slice(cursor), scope)
}

/** One frame of a mockup: its `<head>` styles and its body markup. */
export function renderMockupFrame(
  source: string,
  state: Record<string, unknown>,
  props?: Record<string, unknown>,
): { styles: string; body: string } {
  const { styles, template, componentSource } = readMockupParts(source)
  const values = createMockupComponent(
    componentSource,
    state,
    props,
  ).renderVals()
  return { styles, body: expandTemplate(template.replace(HELMET, ''), values) }
}
