import type { ChapterCopy, ChapterFields } from '../../entities/page/page-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { ChapterEditor, type ChapterLimits } from './chapter-editor'
import { ChapterPanel } from './chapter-panel'
import type { ChapterRow } from './chapter-rows'
import type { ScrollRangePercents } from './to-scroll-range-percents'

const PAGES_COPY = CMS_HOME_MESSAGES.pages

/** The panel of the chapter `openKey`, with its neighbours to step to. */
export function OpenChapterPanel({
  rows,
  openKey,
  scrollRanges,
  limits,
  onOpen,
  onChapterChange,
  onCopyChange,
  onMove,
}: {
  rows: readonly ChapterRow[]
  openKey: string
  scrollRanges: readonly (ScrollRangePercents | null)[]
  limits: ChapterLimits
  onOpen: (chapterKey: string | null) => void
  onChapterChange: (chapterKey: string, edit: Partial<ChapterFields>) => void
  onCopyChange: (chapterKey: string, edit: Partial<ChapterCopy>) => void
  onMove: (position: number, step: -1 | 1, eyebrow: string) => void
}) {
  const position = rows.findIndex(({ chapter }) => chapter.key === openKey)
  const open = rows[position]
  if (open === undefined) {
    return null
  }
  const toStep = (step: number) => {
    const row = rows[(position + step + rows.length) % rows.length]
    return rows.length > 1 && row !== undefined
      ? {
          name: row.name,
          open: () => {
            onOpen(row.chapter.key)
          },
        }
      : undefined
  }
  return (
    <ChapterPanel
      chapterKey={open.chapter.key}
      title={open.name}
      description={PAGES_COPY.panelDescription(open.number)}
      previous={toStep(-1)}
      next={toStep(1)}
      onClose={() => {
        onOpen(null)
      }}
    >
      <ChapterEditor
        key={open.chapter.key}
        heading={PAGES_COPY.chapterHeading(open.number, open.copy.eyebrow)}
        chapter={open.chapter}
        copy={open.copy}
        scrollRange={scrollRanges[position] ?? null}
        limits={limits}
        canMoveUp={position > 0}
        canMoveDown={position < rows.length - 1}
        onChapterChange={(edit) => {
          onChapterChange(open.chapter.key, edit)
        }}
        onCopyChange={(edit) => {
          onCopyChange(open.chapter.key, edit)
        }}
        onMove={(step) => {
          onMove(position, step, open.copy.eyebrow)
        }}
      />
    </ChapterPanel>
  )
}
