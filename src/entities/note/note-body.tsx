import { Card } from '@astryxdesign/core/Card'
import { CodeBlock } from '@astryxdesign/core/CodeBlock'
import { Heading } from '@astryxdesign/core/Heading'
import { List, ListItem } from '@astryxdesign/core/List'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { Ref } from 'react'

import type { Locale } from '../../shared/i18n/locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { formatNoteDate } from './format-note-date'
import { NoteFigure } from './note-figure'
import type { NoteBlock, NoteInlineRun } from './note-query-options'
import { NoteRuns } from './note-runs'

type CaseBlock = Extract<NoteBlock, { kind: 'case' }>['blocks'][number]

/**
 * A note body: the blocks the backend rendered, drawn with Astryx text
 * components. Headings and cases carry the anchors the Outline links to.
 */
export function NoteBody({
  blocks,
  locale,
  caseRef,
  lang,
}: {
  blocks: NoteBlock[]
  locale: Locale
  /** Set on each boxed case: the public page brings it in on scroll. */
  caseRef?: Ref<HTMLDivElement>
  /** The language of the blocks, when the page around them has another. */
  lang?: Locale
}) {
  return (
    <Stack gap={5} {...(lang === undefined ? {} : { lang })}>
      {blocks.map((block, position) => (
        // Blocks never move, so their position is a stable key.
        <NoteBlockView
          key={position}
          block={block}
          locale={locale}
          isLede={position === 0}
          caseRef={caseRef}
        />
      ))}
    </Stack>
  )
}

/** The boxed case of a note. */
function CaseBlockView({
  block,
  caseRef,
}: {
  block: Extract<NoteBlock, { kind: 'case' }>
  caseRef: Ref<HTMLDivElement> | undefined
}) {
  return (
    <Card
      {...(caseRef !== undefined && { ref: caseRef })}
      id={block.id}
      padding={6}
      className="scroll-mt-header border-transparent"
    >
      <Stack gap={3}>
        <Heading
          level={2}
          className="text-lg font-bold leading-normal tracking-normal max-lg:leading-row-title"
        >
          <NoteRuns runs={block.title} />
        </Heading>
        {block.blocks.map((inner, position) => (
          <SimpleBlockView key={position} block={inner} tone="secondary" />
        ))}
      </Stack>
    </Card>
  )
}

function NoteBlockView({
  block,
  locale,
  isLede,
  caseRef,
}: {
  block: NoteBlock
  locale: Locale
  isLede: boolean
  caseRef: Ref<HTMLDivElement> | undefined
}) {
  switch (block.kind) {
    case 'heading':
      return (
        <Heading
          level={block.level}
          id={block.id}
          className="mt-4 scroll-mt-header font-bold leading-normal tracking-normal max-lg:leading-row-title"
        >
          <NoteRuns runs={block.inlines} />
        </Heading>
      )
    case 'case':
      return <CaseBlockView block={block} caseRef={caseRef} />
    case 'metric':
      return <MetricBlockView block={block} locale={locale} />
    case 'figure':
      return <NoteFigure image={block.image} caption={block.caption} />
    case 'paragraph':
      // The mockup opens a note on a larger, quieter paragraph.
      return isLede ? (
        <Text as="p" display="block" size="lg" color="secondary">
          <NoteRuns runs={block.inlines} />
        </Text>
      ) : (
        <SimpleBlockView block={block} />
      )
    default:
      return <SimpleBlockView block={block} />
  }
}

/** A case's text is secondary, a quote's takes its box's colour (mockup Nota). */
type ParagraphTone = 'secondary' | 'inherit'

function SimpleBlockView({
  block,
  tone,
}: {
  block: CaseBlock
  tone?: ParagraphTone
}) {
  switch (block.kind) {
    case 'paragraph':
      return (
        <Paragraph
          runs={block.inlines}
          {...(tone === undefined ? {} : { tone })}
        />
      )
    case 'list':
      return (
        <List
          listStyle={block.isOrdered ? 'decimal' : 'disc'}
          density="compact"
        >
          {block.items.map((item, position) => (
            <ListItem key={position} label={<NoteRuns runs={item} />} />
          ))}
        </List>
      )
    case 'quote':
      return (
        <Card variant="yellow" padding={5} className="text-yellow-vivid">
          <Stack gap={3} as="blockquote">
            {block.paragraphs.map((paragraph, position) => (
              <Paragraph key={position} runs={paragraph} tone="inherit" />
            ))}
          </Stack>
        </Card>
      )
    case 'code':
      return (
        <CodeBlock
          code={block.text}
          language="plaintext"
          hasLanguageLabel={false}
          {...(block.language === null ? {} : { title: block.language })}
        />
      )
  }
}

function Paragraph({
  runs,
  tone,
}: {
  runs: NoteInlineRun[]
  tone?: ParagraphTone
}) {
  return (
    <Text
      as="p"
      display="block"
      {...(tone === undefined ? {} : { color: tone })}
      className="text-prose"
    >
      <NoteRuns runs={runs} />
    </Text>
  )
}

function MetricBlockView({
  block,
  locale,
}: {
  block: Extract<NoteBlock, { kind: 'metric' }>
  locale: Locale
}) {
  const { notes } = useMessages()
  return (
    <Card padding={5}>
      <Stack gap={1}>
        <Text type="display-3">
          {block.reading?.text ?? notes.metricUnavailable}
        </Text>
        <Text>
          <NoteRuns runs={block.label} />
        </Text>
        {block.reading !== null && (
          <Text type="supporting" color="secondary">
            {notes.metricVerifiedAt(
              formatNoteDate(block.reading.verifiedAt, locale),
            )}
          </Text>
        )}
      </Stack>
    </Card>
  )
}
