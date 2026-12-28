import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { TextArea } from '@astryxdesign/core/TextArea'
import { useState } from 'react'

import type {
  ChapterCopy,
  ChapterFields,
  ChapterSource,
} from '../../entities/page/page-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { CmsNotice, CmsNoticeLink } from '../../shared/ui/cms/cms-notice'
import { RangeField } from '../../shared/ui/cms/range-field'
import { ChapterLabelInput } from './chapter-label-input'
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
  labelMaxLength,
  onCopyChange,
}: {
  source: ChapterSource
  copy: ChapterCopy
  labelMaxLength: number
  onCopyChange: (edit: Partial<ChapterCopy>) => void
}) {
  return (
    <>
      <Grid columns={2} gap={3}>
        <ChapterLabelInput
          label={PAGES_COPY.fields.eyebrow}
          value={copy.eyebrow}
          maxLength={labelMaxLength}
          onChange={(eyebrow) => {
            onCopyChange({ eyebrow })
          }}
        />
        <ChapterLabelInput
          label={PAGES_COPY.fields.indexLabel}
          value={copy.indexLabel ?? ''}
          maxLength={labelMaxLength}
          toHint={PAGES_COPY.fields.indexLabelHint}
          onChange={(indexLabel) => {
            onCopyChange({ indexLabel })
          }}
        />
      </Grid>
      {source === 'profile' ? (
        <CmsNotice
          tone="info"
          isTopAligned
          lead={PAGES_COPY.profileSource.lead}
        >
          <CmsNoticeLink href="/cms/profilo">
            {PAGES_COPY.profileSource.link}
          </CmsNoticeLink>
          .
        </CmsNotice>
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
    </>
  )
}

/**
 * What the server lets a chapter take (`home.getEditorLimits`): the scroll
 * share range, the sources in the order the Selector offers them, the length
 * of its labels and the gallery size.
 */
export interface ChapterLimits {
  scrollShare: { min: number; max: number }
  chapterSources: readonly ChapterSource[]
  /** Longer than this, an eyebrow or index name is not saved. */
  chapterLabelMaxLength: number
  slabCount: number
}

export function toSourceLabel(source: ChapterSource, slabCount: number) {
  const label = PAGES_COPY.sources[source]
  return typeof label === 'string' ? label : label(String(slabCount))
}

function ArrowIcon({ step }: { step: -1 | 1 }) {
  return (
    <svg
      className="size-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d={step === -1 ? 'M12 19V6M6 11l6-6 6 6' : 'M12 5v13M6 13l6 6 6-6'}
      />
    </svg>
  )
}

/** Resolutions 17, 18: every move is a button, so the keyboard does it too. */
function MoveButtons({
  heading,
  canMoveUp,
  canMoveDown,
  onMove,
}: {
  heading: string
  canMoveUp: boolean
  canMoveDown: boolean
  onMove: (step: -1 | 1) => void
}) {
  return (
    <HStack gap={3}>
      <Button
        className="flex-1"
        icon={<ArrowIcon step={-1} />}
        label={PAGES_COPY.moveUp(heading)}
        isDisabled={!canMoveUp}
        onClick={() => {
          onMove(-1)
        }}
      >
        {PAGES_COPY.moveUpShort}
      </Button>
      <Button
        className="flex-1"
        icon={<ArrowIcon step={1} />}
        label={PAGES_COPY.moveDown(heading)}
        isDisabled={!canMoveDown}
        onClick={() => {
          onMove(1)
        }}
      >
        {PAGES_COPY.moveDownShort}
      </Button>
    </HStack>
  )
}

/**
 * One chapter of a page, in its panel: the moves, its visibility, its copy in
 * the locale on screen (eyebrow, title, copy, points, calls to action) and
 * its source and scroll share. The hero's title and copy come from the
 * Profile.
 */
export function ChapterEditor({
  heading,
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
  /** The chapter as the move buttons name it: number and name. */
  heading: string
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
  return (
    <>
      <MoveButtons {...{ heading, canMoveUp, canMoveDown, onMove }} />
      <Switch
        // The boards' row is as tall as the switch; a finger still gets 44px.
        className="min-h-6 py-0"
        label={PAGES_COPY.fields.isVisible}
        labelPosition="start"
        labelSpacing="spread"
        value={chapter.isVisible}
        onChange={(isVisible) => {
          onChapterChange({ isVisible })
        }}
      />
      <ChapterCopyFields
        source={chapter.source}
        copy={copy}
        labelMaxLength={limits.chapterLabelMaxLength}
        onCopyChange={onCopyChange}
      />
      <Selector
        label={PAGES_COPY.fields.source}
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
      <RangeField
        label={PAGES_COPY.fields.scrollShare}
        description={PAGES_COPY.scrollShareDescription(
          scrollRange === null
            ? null
            : {
                start: String(scrollRange.scrollRangeStartPercent),
                end: String(scrollRange.scrollRangeEndPercent),
              },
        )}
        value={chapter.scrollShare}
        min={limits.scrollShare.min}
        max={limits.scrollShare.max}
        step={1}
        format={String}
        onChange={(scrollShare) => {
          onChapterChange({ scrollShare })
        }}
      />
      <CtaListEditor
        field={`chapters.${copy.chapterKey}.ctas`}
        ctas={copy.ctas}
        onChange={(ctas) => {
          onCopyChange({ ctas })
        }}
      />
    </>
  )
}
