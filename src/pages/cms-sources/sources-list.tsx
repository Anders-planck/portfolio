import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { Fragment } from 'react'

import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsEmpty } from '../../shared/ui/cms/cms-states'
import { CmsStatus } from '../../shared/ui/cms/cms-status'
import { SOURCES_MESSAGES } from './sources-messages'
import { type SourceRow, toSourceRowViewFromRow } from './to-source-row-view'

export interface SourcesListProps {
  rows: SourceRow[]
  selectedKey: string | null
  onOpen: (key: string) => void
}

/** Fonti: one row per metric, value first; the row opens its source. */
export function SourcesList({ rows, selectedKey, onOpen }: SourcesListProps) {
  if (rows.length === 0) {
    return (
      <CmsEmpty
        title={SOURCES_MESSAGES.empty}
        description={SOURCES_MESSAGES.emptyHint}
      />
    )
  }
  return (
    // The boards' Fonti rows are 54px, shorter than the shared 58. In a list
    // too narrow for one line (under 360px of window) the name takes its own.
    // Beside a panel a long name takes more lines: cut, several read the same.
    <VStack className="@container @max-xs:[&_li]:flex-wrap @max-xs:[&_li>button]:order-first @max-xs:[&_li>button]:basis-full [&_li]:min-h-13.5 [&_li]:py-1.5 sm:@max-xl:[&_li>button_[data-type=body]]:line-clamp-3 sm:@max-xl:[&_li>button_[data-type=body]]:whitespace-normal sm:@max-xl:[&_li>button_[data-type=body]]:[word-break:normal]">
      <CmsList label={SOURCES_MESSAGES.listLabel}>
        {rows.map((row) => {
          const view = toSourceRowViewFromRow(row)
          // A narrow row has no room for "nessun valore" and a long state on
          // one line each: they wrap, or the name is left a letter wide.
          const isLongState =
            row.status.kind === 'failing' ||
            row.status.kind === 'awaiting-reading'
          return (
            <CmsRow
              key={row.key}
              lead={
                <HStack
                  // «nessun valore» takes two lines where the name needs the room.
                  className={`min-w-22 sm:w-26 ${row.display === null ? 'max-sm:w-22 sm:@max-xl:w-22' : 'sm:@max-xl:w-auto'}`}
                >
                  <Text
                    size="xl"
                    weight="semibold"
                    className="tracking-(--cms-figure-tracking)"
                  >
                    {view.value}
                  </Text>
                </HStack>
              }
              // «download/anno»: a phone's row may break it after the slash only.
              title={row.label.split('/').map((part, index) => (
                <Fragment key={index}>
                  {index > 0 && (
                    <>
                      /<wbr />
                    </>
                  )}
                  {part}
                </Fragment>
              ))}
              description={view.origin}
              // Beside a panel the kind goes, as on the phone: the name needs
              // the room.
              meta={<Token label={view.kind} className="@max-xl:hidden" />}
              end={
                <HStack
                  className={`sm:min-w-29.5 sm:@max-xl:min-w-0 ${isLongState ? '@max-xl:max-w-24 @max-xl:[&_*]:whitespace-normal' : ''}`}
                >
                  <CmsStatus
                    tone={view.status.tone}
                    label={view.status.label}
                  />
                </HStack>
              }
              isSelected={row.key === selectedKey}
              onClick={() => {
                onOpen(row.key)
              }}
            />
          )
        })}
      </CmsList>
    </VStack>
  )
}
