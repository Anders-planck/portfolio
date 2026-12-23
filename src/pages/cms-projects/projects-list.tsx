import { Center } from '@astryxdesign/core/Center'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'
import type { ProjectRow } from '../../entities/project/project-draft'
import { toRowStatus } from '../../entities/project/to-row-status'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsStatus } from '../../shared/ui/cms/cms-status'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'
import { toRowChecks, toRowProof, toRowTitle } from './project-row-facts'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/** A project's place in the whole order, as two digits. */
export function toOrderMark(rows: readonly ProjectRow[], key: string) {
  return String(rows.findIndex((row) => row.key === key) + 1).padStart(2, '0')
}

/**
 * On the desktop a fixed column: a longer state overflows it, as on the board,
 * where «Mai pubblicato» is long enough to squeeze its dot away.
 */
function RowState({ row, isPhone }: { row: ProjectRow; isPhone: boolean }) {
  const status = toRowStatus(row)
  if (isPhone) {
    // A two-part state takes two lines, so the title keeps its room.
    return (
      <HStack className="max-w-28 [&_*]:whitespace-normal">
        <CmsStatus {...status} />
      </HStack>
    )
  }
  return (
    <HStack className="w-23 shrink-0">
      {status.label === LIST_COPY.statuses.draft ? (
        <Text
          type="body"
          size="sm"
          weight="medium"
          className="pl-1.75 whitespace-nowrap"
        >
          {status.label}
        </Text>
      ) : (
        <HStack className="[&_*]:whitespace-normal">
          <CmsStatus {...status} />
        </HStack>
      )}
    </HStack>
  )
}

/**
 * The projects as rows, in project order. `rows` are the rows shown;
 * `allRows` is the whole list the numbers belong to.
 */
export function ProjectsList({
  rows,
  allRows,
  openKey,
  onOpen,
}: {
  rows: readonly ProjectRow[]
  allRows: readonly ProjectRow[]
  openKey: string | null
  onOpen: (key: string) => void
}) {
  const isPhone = useIsPhoneCms()
  return (
    // Beside a panel the list is narrow: the languages go, as on the phone, and
    // a long line of real data wraps instead of being cut.
    <VStack
      className={
        isPhone
          ? // Under 360px of window the name takes its own line, as in Fonti.
            '@container @max-xs:[&_li]:flex-wrap @max-xs:[&_li>button]:order-first @max-xs:[&_li>button]:basis-full'
          : '@container @max-xl:[&_li_*]:line-clamp-none @max-xl:[&_li_*]:break-normal @max-xl:[&_li_*]:whitespace-normal'
      }
    >
      <CmsList label={LIST_COPY.title}>
        {rows.map((row) => (
          <CmsRow
            key={row.key}
            lead={
              <Center
                className={`size-10 rounded-md border border-black/10 ${PROJECT_COLOR_CLASSES[row.colorToken]}`}
              >
                <Text type="body" size="xsm" weight="semibold" color="inherit">
                  {toOrderMark(allRows, row.key)}
                </Text>
              </Center>
            }
            title={toRowTitle(row)}
            description={[
              CMS_PROJECT_MESSAGES.kinds[row.kind],
              // Before the number: a long line is cut at its end.
              toRowChecks(row),
              toRowProof(row),
            ]
              .filter((part) => part !== null)
              .join(LIST_COPY.localeSeparator)}
            meta={
              <Text
                type="supporting"
                size="xsm"
                color="secondary"
                className="@max-xl:hidden"
              >
                {row.locales
                  .map((locale) => CMS_MESSAGES.locale.names[locale])
                  .join(LIST_COPY.localeSeparator) || LIST_COPY.noLocales}
              </Text>
            }
            end={<RowState row={row} isPhone={isPhone} />}
            isSelected={openKey === row.key}
            onClick={() => {
              onOpen(row.key)
            }}
          />
        ))}
      </CmsList>
    </VStack>
  )
}
