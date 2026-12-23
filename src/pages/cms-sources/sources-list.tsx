import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'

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
    // The boards' Fonti rows are 54px, shorter than the shared 58.
    <VStack className="[&_li]:min-h-13.5 [&_li]:py-1.5">
      <CmsList label={SOURCES_MESSAGES.listLabel}>
        {rows.map((row) => {
          const view = toSourceRowViewFromRow(row)
          // A phone's row has no room for "nessun valore" and "Non risponde
          // dal …" on one line each: they wrap, or the name is left a letter
          // wide.
          const failing = row.status.kind === 'failing'
          return (
            <CmsRow
              key={row.key}
              lead={
                <HStack
                  className={`min-w-22 sm:w-26 ${row.display === null ? 'max-sm:w-22' : ''}`}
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
              title={row.label}
              description={view.origin}
              meta={<Token label={view.kind} />}
              end={
                <HStack
                  className={`sm:min-w-29.5 ${failing ? 'max-sm:max-w-24 max-sm:[&_*]:whitespace-normal' : ''}`}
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
