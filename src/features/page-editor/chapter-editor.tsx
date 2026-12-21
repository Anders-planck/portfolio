import { Button } from '@astryxdesign/core/Button'
import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Section } from '@astryxdesign/core/Section'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack, Stack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useId, useState } from 'react'

import type {
  ChapterCopy,
  ChapterFields,
  ChapterSource,
} from '../../entities/page/page-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { CtaListEditor } from './cta-list-editor'
import type { ScrollRangePercents } from './to-scroll-range-percents'

const PAGES_COPY = CMS_HOME_MESSAGES.pages

/** Points are written one per line; an empty line is no point. */
function toPointsFromText(text: string): string[] {
  return text.split('\n').filter((line) => line.trim() !== '')
}

function PointsInput({
  points,
  onChange,
}: {
  points: readonly string[]
  onChange: (points: string[]) => void
}) {
  // The text as typed, so a new empty line stays while the next point is
  // written; the points saved leave empty lines out.
  const [text, setText] = useState(() => points.join('\n'))
  return (
    <TextArea
      label={PAGES_COPY.fields.points}
      value={text}
      onChange={(value) => {
        setText(value)
        onChange(toPointsFromText(value))
      }}
    />
  )
}

function ChapterCopyFields({
  source,
  copy,
  onCopyChange,
}: {
  source: ChapterSource
  copy: ChapterCopy
  onCopyChange: (edit: Partial<ChapterCopy>) => void
}) {
  return (
    <>
      <TextInput
        label={PAGES_COPY.fields.eyebrow}
        value={copy.eyebrow}
        onChange={(eyebrow) => {
          onCopyChange({ eyebrow })
        }}
      />
      <TextInput
        label={PAGES_COPY.fields.indexLabel}
        value={copy.indexLabel ?? ''}
        onChange={(indexLabel) => {
          onCopyChange({ indexLabel })
        }}
      />
      {source === 'profile' ? (
        <Text type="supporting">{PAGES_COPY.profileSourceNote}</Text>
      ) : (
        <>
          {/* A line break in the title is a line break on the page. */}
          <TextArea
            label={PAGES_COPY.fields.title}
            rows={2}
            value={copy.title}
            onChange={(title) => {
              onCopyChange({ title })
            }}
          />
          <TextArea
            label={PAGES_COPY.fields.body}
            value={copy.body}
            onChange={(body) => {
              onCopyChange({ body })
            }}
          />
        </>
      )}
      {source === 'page' && (
        <PointsInput
          points={copy.points}
          onChange={(points) => {
            onCopyChange({ points })
          }}
        />
      )}
      <CtaListEditor
        ctas={copy.ctas}
        onChange={(ctas) => {
          onCopyChange({ ctas })
        }}
      />
    </>
  )
}

/**
 * What the server lets a chapter take (`home.getEditorLimits`): the scroll
 * share range, the sources in the order the Selector offers them, and the
 * gallery size.
 */
export interface ChapterLimits {
  scrollShare: { min: number; max: number }
  chapterSources: readonly ChapterSource[]
  slabCount: number
}

function toSourceLabel(source: ChapterSource, slabCount: number) {
  const label = PAGES_COPY.sources[source]
  return typeof label === 'string' ? label : label(String(slabCount))
}

function ChapterSettingsFields({
  chapter,
  scrollRange,
  limits,
  onChapterChange,
}: {
  chapter: ChapterFields
  scrollRange: ScrollRangePercents | null
  limits: ChapterLimits
  onChapterChange: (edit: Partial<ChapterFields>) => void
}) {
  const { fields } = PAGES_COPY
  const description = PAGES_COPY.scrollShareDescription(
    scrollRange === null
      ? null
      : {
          start: String(scrollRange.scrollRangeStartPercent),
          end: String(scrollRange.scrollRangeEndPercent),
        },
  )
  return (
    <>
      <NumberInput
        label={fields.scrollShare}
        description={description}
        value={chapter.scrollShare}
        min={limits.scrollShare.min}
        max={limits.scrollShare.max}
        onChange={(scrollShare) => {
          onChapterChange({ scrollShare })
        }}
      />
      <Switch
        label={fields.isVisible}
        value={chapter.isVisible}
        onChange={(isVisible) => {
          onChapterChange({ isVisible })
        }}
      />
      <Selector
        label={fields.source}
        value={chapter.source}
        options={limits.chapterSources.map((source) => ({
          value: source,
          label: toSourceLabel(source, limits.slabCount),
        }))}
        onChange={(source) => {
          const picked = limits.chapterSources.find(
            (chapterSource) => chapterSource === source,
          )
          if (picked !== undefined) {
            onChapterChange({ source: picked })
          }
        }}
      />
    </>
  )
}

/**
 * One chapter of a page: its copy in the locale on screen (eyebrow, title,
 * copy, points, calls to action) and its shared settings (scroll share,
 * visibility, source), with the buttons that move it by keyboard
 * (resolutions 17, 18). The hero's title and copy come from the Profile.
 */
export function ChapterEditor({
  chapterNumber,
  chapter,
  copy,
  scrollRange,
  limits,
  canMoveUp,
  canMoveDown,
  onChapterChange,
  onCopyChange,
  onMove,
}: {
  chapterNumber: string
  chapter: ChapterFields
  copy: ChapterCopy
  scrollRange: ScrollRangePercents | null
  limits: ChapterLimits
  canMoveUp: boolean
  canMoveDown: boolean
  onChapterChange: (edit: Partial<ChapterFields>) => void
  onCopyChange: (edit: Partial<ChapterCopy>) => void
  onMove: (step: -1 | 1) => void
}) {
  // The chapter's short name where it has one (cms-pagine, column "Capitolo").
  const shortName =
    copy.indexLabel === undefined || copy.indexLabel === ''
      ? copy.eyebrow
      : copy.indexLabel
  const heading = PAGES_COPY.chapterHeading(chapterNumber, shortName)
  const headingId = useId()
  return (
    <Section>
      <Stack as="section" aria-labelledby={headingId}>
        <FormLayout>
          <HStack gap={2} align="center" justify="between">
            <Heading level={3} id={headingId}>
              {heading}
            </Heading>
            <HStack gap={2}>
              <Button
                size="sm"
                label={PAGES_COPY.moveUp(heading)}
                isDisabled={!canMoveUp}
                onClick={() => {
                  onMove(-1)
                }}
              />
              <Button
                size="sm"
                label={PAGES_COPY.moveDown(heading)}
                isDisabled={!canMoveDown}
                onClick={() => {
                  onMove(1)
                }}
              />
            </HStack>
          </HStack>
          <ChapterCopyFields
            source={chapter.source}
            copy={copy}
            onCopyChange={onCopyChange}
          />
          <ChapterSettingsFields
            chapter={chapter}
            scrollRange={scrollRange}
            limits={limits}
            onChapterChange={onChapterChange}
          />
        </FormLayout>
      </Stack>
    </Section>
  )
}
