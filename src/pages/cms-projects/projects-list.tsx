import { Center } from '@astryxdesign/core/Center'
import { HStack } from '@astryxdesign/core/Stack'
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
            <Text type="supporting" size="xsm" color="secondary">
              {row.locales
                .map((locale) => CMS_MESSAGES.locale.names[locale])
                .join(LIST_COPY.localeSeparator) || LIST_COPY.noLocales}
            </Text>
          }
          end={
            <HStack className={isPhone ? '' : 'min-w-23'}>
              <CmsStatus {...toRowStatus(row)} />
            </HStack>
          }
          isSelected={openKey === row.key}
          onClick={() => {
            onOpen(row.key)
          }}
        />
      ))}
    </CmsList>
  )
}
