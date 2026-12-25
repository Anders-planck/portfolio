import type { ChapterCopy, ChapterFields } from '../../entities/page/page-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { StepPanel } from '../../shared/ui/step-panel'
import { ChapterEditor, type ChapterLimits } from './chapter-editor'
import type { ChapterRow } from './chapter-rows'
import type { ScrollRangePercents } from './to-scroll-range-percents'

const PAGES_COPY = CMS_HOME_MESSAGES.pages

/** The panel of the chapter `openKey`, with its neighbours to step to. */
export function OpenChapterPanel({
  rows,
  openKey,
  held,
  scrollRanges,
  limits,
  onOpen,
  onChapterChange,
  onCopyChange,
  onMove,
}: {
  rows: readonly ChapterRow[]
  openKey: string
  /** The open chapter's labels typed past their limit, shown in its fields. */
  held?: Partial<ChapterCopy> | undefined
  scrollRanges: readonly (ScrollRangePercents | null)[]
  limits: ChapterLimits
  onOpen: (chapterKey: string | null) => void
  onChapterChange: (chapterKey: string, edit: Partial<ChapterFields>) => void
  onCopyChange: (chapterKey: string, edit: Partial<ChapterCopy>) => void
  onMove: (position: number, step: -1 | 1, name: string) => void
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
    <StepPanel
      itemKey={open.chapter.key}
      title={open.name}
      description={PAGES_COPY.panelDescription(open.number)}
      // With two chapters both ways lead to the other one: one button.
      previous={rows.length > 2 ? toStep(-1) : undefined}
      next={toStep(1)}
      onClose={() => {
        onOpen(null)
      }}
    >
      <ChapterEditor
        key={open.chapter.key}
        heading={PAGES_COPY.chapterHeading(open.number, open.name)}
        chapter={open.chapter}
        copy={{ ...open.copy, ...held }}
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
          onMove(position, step, open.name)
        }}
      />
    </StepPanel>
  )
}
