import { Center } from '@astryxdesign/core/Center'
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
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import { CmsStatus } from '../../shared/ui/cms/cms-status'
import {
  ChapterEditor,
  type ChapterLimits,
  toSourceLabel,
} from './chapter-editor'
import { ChapterPanel } from './chapter-panel'
import { ChapterStrip } from './chapter-strip'
import { toChapterToneClasses } from './chapter-tones'
import { toMovedItems } from './to-moved-items'
import { toScrollRangePercents } from './to-scroll-range-percents'

const PAGES_COPY = CMS_HOME_MESSAGES.pages

/** The chapters' order, settings and copy as typed, saved at every change. */
function useChapterDraft(
  initialFields: PageFields,
  initialContent: PageContent,
  onEdit: (edit: PageEdit) => void,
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
    editCopy: (chapterKey: string, edit: Partial<ChapterCopy>) => {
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
 * alone), which the autosave saves; the CMS keys it by locale.
 */
export function PageEditor({
  initialFields,
  initialContent,
  limits,
  heroTitle,
  onEdit,
}: {
  initialFields: PageFields
  initialContent: PageContent
  limits: ChapterLimits
  /** The Profile's headline, shown on the hero's row. */
  heroTitle: string
  onEdit: (edit: PageEdit) => void
}) {
  const { chapters, toCopy, editChapters, editCopy } = useChapterDraft(
    initialFields,
    initialContent,
    onEdit,
  )
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [movedAnnouncement, setMovedAnnouncement] = useState('')
  const scrollRanges = toScrollRangePercents(chapters)
  const rows = chapters.map((chapter, chapterIndex) => ({
    chapter,
    copy: toCopy(chapter.key),
    name: toChapterShortName(toCopy(chapter.key)) || PAGES_COPY.unnamed,
    number: toChapterNumber(chapterIndex),
    range: scrollRanges[chapterIndex] ?? null,
  }))

  if (chapters.length === 0) {
    return <CmsEmpty title={PAGES_COPY.empty} />
  }

  const position = rows.findIndex(({ chapter }) => chapter.key === openKey)
  const open = rows[position]
  const toStep = (step: number) => {
    const row = rows[(position + step + rows.length) % rows.length]
    return rows.length > 1 && row !== undefined
      ? {
          name: row.name,
          open: () => {
            setOpenKey(row.chapter.key)
          },
        }
      : undefined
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
      <CmsList label={PAGES_COPY.listLabel}>
        {rows.map(({ chapter, copy, name, number }, chapterIndex) => (
          <CmsRow
            key={chapter.key}
            lead={
              <Center
                className={`size-10 rounded-md border border-border ${toChapterToneClasses(chapterIndex)}`}
              >
                <Text type="body" size="xsm" weight="semibold" color="inherit">
                  {number}
                </Text>
              </Center>
            }
            title={name}
            description={chapter.source === 'profile' ? heroTitle : copy.title}
            meta={
              <Text type="supporting" color="secondary">
                {chapter.source === 'page'
                  ? PAGES_COPY.pageRowSource
                  : toSourceLabel(chapter.source, limits.slabCount)}
              </Text>
            }
            end={
              !chapter.isVisible && (
                <CmsStatus tone="muted" label={PAGES_COPY.hidden} />
              )
            }
            hasChevron
            isSelected={chapter.key === openKey}
            onClick={() => {
              setOpenKey(chapter.key)
            }}
          />
        ))}
      </CmsList>
      <VisuallyHidden as="p">
        <span role="status">{movedAnnouncement}</span>
      </VisuallyHidden>
      {open !== undefined && (
        <ChapterPanel
          chapterKey={open.chapter.key}
          title={open.name}
          description={PAGES_COPY.panelDescription(open.number)}
          previous={toStep(-1)}
          next={toStep(1)}
          onClose={() => {
            setOpenKey(null)
          }}
        >
          <ChapterEditor
            key={open.chapter.key}
            heading={PAGES_COPY.chapterHeading(open.number, open.copy.eyebrow)}
            chapter={open.chapter}
            copy={open.copy}
            scrollRange={open.range}
            limits={limits}
            canMoveUp={position > 0}
            canMoveDown={position < rows.length - 1}
            onChapterChange={(edit) => {
              editChapters(
                chapters.map((current) =>
                  current.key === open.chapter.key
                    ? { ...current, ...edit }
                    : current,
                ),
              )
            }}
            onCopyChange={(edit) => {
              editCopy(open.chapter.key, edit)
            }}
            onMove={(step) => {
              const moved = position + step
              editChapters(toMovedItems(chapters, position, step))
              setMovedAnnouncement(
                PAGES_COPY.moved(
                  PAGES_COPY.chapterHeading(
                    toChapterNumber(moved),
                    open.copy.eyebrow,
                  ),
                  String(moved + 1),
                  String(chapters.length),
                ),
              )
            }}
          />
        </ChapterPanel>
      )}
    </>
  )
}
