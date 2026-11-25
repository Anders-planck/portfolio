import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useState } from 'react'

import { toChapterNumber } from '../../entities/chapter/to-chapter-number'
import {
  type ChapterCopy,
  type ChapterFields,
  type PageContent,
  type PageEdit,
  type PageFields,
  toChapterCopies,
  toEmptyChapterCopy,
} from '../../entities/page/page-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { ChapterEditor, type ChapterLimits } from './chapter-editor'
import { toMovedChapters } from './to-moved-chapters'
import { toScrollRangePercents } from './to-scroll-range-percents'

const PAGES_COPY = CMS_HOME_MESSAGES.pages

/**
 * Home's chapters in one locale (cms-pagine): order, copy, scroll share,
 * visibility and source. It owns the values being typed (LEN-05) and hands
 * every change to `onEdit` as the whole chapter list or the whole copy of
 * the locale, which the autosave saves; the CMS keys it by locale.
 */
export function PageEditor({
  initialFields,
  initialContent,
  limits,
  onEdit,
}: {
  initialFields: PageFields
  initialContent: PageContent
  limits: ChapterLimits
  onEdit: (edit: PageEdit) => void
}) {
  const [chapters, setChapters] = useState(initialFields.chapters)
  const [copies, setCopies] = useState(() =>
    toChapterCopies(initialFields, initialContent),
  )
  const scrollRanges = toScrollRangePercents(chapters)

  const editChapters = (next: ChapterFields[]) => {
    setChapters(next)
    onEdit({ fields: { chapters: next } })
  }
  const editCopy = (chapterKey: string, edit: Partial<ChapterCopy>) => {
    const next = copies.map((copy) =>
      copy.chapterKey === chapterKey ? { ...copy, ...edit } : copy,
    )
    setCopies(next)
    onEdit({ content: { chapters: next } })
  }

  return (
    <VStack gap={6}>
      <Heading level={2}>{PAGES_COPY.homeHeading}</Heading>
      {chapters.length === 0 && <Text type="body">{PAGES_COPY.empty}</Text>}
      {chapters.map((chapter, chapterIndex) => (
        <ChapterEditor
          key={chapter.key}
          chapterNumber={toChapterNumber(chapterIndex)}
          chapter={chapter}
          copy={
            copies.find((copy) => copy.chapterKey === chapter.key) ??
            toEmptyChapterCopy(chapter.key)
          }
          scrollRange={scrollRanges[chapterIndex] ?? null}
          limits={limits}
          canMoveUp={chapterIndex > 0}
          canMoveDown={chapterIndex < chapters.length - 1}
          onChapterChange={(edit) => {
            editChapters(
              chapters.map((current) =>
                current.key === chapter.key ? { ...current, ...edit } : current,
              ),
            )
          }}
          onCopyChange={(edit) => {
            editCopy(chapter.key, edit)
          }}
          onMove={(step) => {
            editChapters(toMovedChapters(chapters, chapterIndex, step))
          }}
        />
      ))}
    </VStack>
  )
}
