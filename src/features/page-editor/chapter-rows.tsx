import { Center } from '@astryxdesign/core/Center'
import { Text } from '@astryxdesign/core/Text'

import type { ChapterCopy, ChapterFields } from '../../entities/page/page-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsStatus } from '../../shared/ui/cms/cms-status'
import { toSourceLabel } from './chapter-editor'
import { toChapterToneClasses } from './chapter-tones'

const PAGES_COPY = CMS_HOME_MESSAGES.pages

/** A chapter as its row, its panel and the scroll strip name it. */
export interface ChapterRow {
  chapter: ChapterFields
  copy: ChapterCopy
  name: string
  number: string
}

/** Home's chapters in order, a row each; a row opens its chapter. */
export function ChapterRows({
  rows,
  openKey,
  heroTitle,
  slabCount,
  onOpen,
}: {
  rows: readonly ChapterRow[]
  openKey: string | null
  /** The Profile's headline, the hero's title. */
  heroTitle: string
  slabCount: number
  onOpen: (chapterKey: string) => void
}) {
  return (
    <CmsList label={PAGES_COPY.listLabel}>
      {rows.map(({ chapter, copy, name, number }, chapterIndex) => (
        <CmsRow
          key={chapter.key}
          lead={
            <Center
              className={`size-10 rounded-md border border-(--color-text-primary)/10 ${toChapterToneClasses(chapterIndex)}`}
            >
              <Text type="body" size="xsm" weight="semibold" color="inherit">
                {number}
              </Text>
            </Center>
          }
          title={name}
          description={chapter.source === 'profile' ? heroTitle : copy.title}
          meta={
            <Text type="body" size="xsm" color="secondary">
              {chapter.source === 'page'
                ? PAGES_COPY.pageRowSource
                : toSourceLabel(chapter.source, slabCount)}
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
            onOpen(chapter.key)
          }}
        />
      ))}
    </CmsList>
  )
}
