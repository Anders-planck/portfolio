import { Text } from '@astryxdesign/core/Text'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import { useState } from 'react'

import { toChapterNumber } from '../../entities/chapter/to-chapter-number'
import { toChapterShortName } from '../../entities/chapter/to-chapter-short-name'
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
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import type { ChapterLimits } from './chapter-editor'
import { ChapterRows } from './chapter-rows'
import { ChapterStrip } from './chapter-strip'
import { type HeldCopies, toHeldCopies, toSavedCopyEdit } from './held-labels'
import { OpenChapterPanel } from './open-chapter-panel'
import { toMovedItems } from './to-moved-items'
import { toScrollRangePercents } from './to-scroll-range-percents'

const PAGES_COPY = CMS_HOME_MESSAGES.pages

/** What the page holds back while a label is past its limit (PagineLimite). */
interface LabelHold {
  held: HeldCopies
  onHeldChange: (held: HeldCopies) => void
  labelMaxLength: number
}

/**
 * The chapters' order, settings and copy, saved at every change but for a
 * label past its limit, which is held back while the rest is saved.
 */
function useChapterDraft(
  initialFields: PageFields,
  initialContent: PageContent,
  onEdit: (edit: PageEdit) => void,
  hold: LabelHold,
) {
  const [chapters, setChapters] = useState(initialFields.chapters)
  const [copies, setCopies] = useState(() =>
    toChapterCopies(initialFields, initialContent),
  )
  // The chapters whose copy was typed in: only those are saved for the
  // locale, so the rest keep falling back to the next locale.
  const [editedKeys, setEditedKeys] = useState<ReadonlySet<string>>(new Set())

  return {
    chapters,
    toCopy: (chapterKey: string) =>
      copies.find((copy) => copy.chapterKey === chapterKey) ??
      toEmptyChapterCopy(chapterKey),
    editChapters: (next: ChapterFields[]) => {
      setChapters(next)
      onEdit({ fields: { chapters: next } })
    },
    editCopy: (chapterKey: string, typed: Partial<ChapterCopy>) => {
      const held = toHeldCopies(
        hold.held,
        chapterKey,
        typed,
        hold.labelMaxLength,
      )
      hold.onHeldChange(held)
      const edit = toSavedCopyEdit(typed, held[chapterKey])
      if (Object.keys(edit).length === 0) {
        return
      }
      const next = copies.map((copy) =>
        copy.chapterKey === chapterKey ? { ...copy, ...edit } : copy,
      )
      const nextEditedKeys = new Set(editedKeys).add(chapterKey)
      setCopies(next)
      setEditedKeys(nextEditedKeys)
      onEdit({
        content: {
          chapters: next.filter((copy) => nextEditedKeys.has(copy.chapterKey)),
        },
      })
    },
  }
}

/**
 * Home's chapters in one locale: their share of the scroll, a row each and
 * the open one in the panel. It owns the values being typed (LEN-05) and
 * hands every change to `onEdit` as the whole chapter list or the copy of the
 * chapters edited so far in the locale (never an empty record for one left
 * alone), which the autosave saves; the CMS keys it by locale. A label past
 * its limit goes to `onHeldChange` instead, and the rows keep its saved one.
 */
export function PageEditor({
  initialFields,
  initialContent,
  limits,
  heroTitle,
  held,
  onHeldChange,
  onEdit,
}: {
  initialFields: PageFields
  initialContent: PageContent
  limits: ChapterLimits
  /** The Profile's headline, shown on the hero's row. */
  heroTitle: string
  /** The labels held back in this locale, kept by the page across locales. */
  held: HeldCopies
  onHeldChange: (held: HeldCopies) => void
  onEdit: (edit: PageEdit) => void
}) {
  const { chapters, toCopy, editChapters, editCopy } = useChapterDraft(
    initialFields,
    initialContent,
    onEdit,
    { held, onHeldChange, labelMaxLength: limits.chapterLabelMaxLength },
  )
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [movedAnnouncement, setMovedAnnouncement] = useState('')
  const scrollRanges = toScrollRangePercents(chapters)
  const rows = chapters.map((chapter, chapterIndex) => {
    const number = toChapterNumber(chapterIndex)
    const copy = toCopy(chapter.key)
    return {
      chapter,
      copy,
      name: toChapterShortName(copy) || PAGES_COPY.unnamed(number),
      number,
      range: scrollRanges[chapterIndex] ?? null,
    }
  })

  if (chapters.length === 0) {
    return <CmsEmpty title={PAGES_COPY.empty} />
  }

  return (
    <>
      <ChapterStrip
        chapters={rows.map(({ chapter, name, range }) => ({
          key: chapter.key,
          name,
          range,
        }))}
        onOpen={setOpenKey}
      />
      <ChapterRows
        rows={rows}
        openKey={openKey}
        heroTitle={heroTitle}
        slabCount={limits.slabCount}
        onOpen={setOpenKey}
      />
      <VisuallyHidden as="p">
        <Text role="status">{movedAnnouncement}</Text>
      </VisuallyHidden>
      {openKey !== null && (
        <OpenChapterPanel
          rows={rows}
          openKey={openKey}
          held={held[openKey]}
          scrollRanges={scrollRanges}
          limits={limits}
          onOpen={setOpenKey}
          onChapterChange={(key, edit) => {
            editChapters(
              chapters.map((current) =>
                current.key === key ? { ...current, ...edit } : current,
              ),
            )
          }}
          onCopyChange={editCopy}
          onMove={(position, step, name) => {
            editChapters(toMovedItems(chapters, position, step))
            setMovedAnnouncement(
              PAGES_COPY.moved(
                PAGES_COPY.chapterHeading(
                  toChapterNumber(position + step),
                  name,
                ),
                String(position + step + 1),
                String(chapters.length),
              ),
            )
          }}
        />
      )}
    </>
  )
}
