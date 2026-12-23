import { Grid } from '@astryxdesign/core/Grid'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { ProjectRow } from '../../entities/project/project-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { LOCALES } from '../../shared/i18n/locale'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/** One bar per language: written, or still missing. */
export function ProjectLocaleBars({
  locales,
}: {
  locales: ProjectRow['locales']
}) {
  return (
    <VStack gap={2}>
      <Text type="body" size="sm" weight="semibold">
        {LIST_COPY.languages}
      </Text>
      <Grid columns={4} gap={1.5}>
        {LOCALES.map((locale) => {
          const isReady = locales.includes(locale)
          return (
            <VStack
              key={locale}
              className={`border-t-4 pt-1.75 ${isReady ? 'border-accent' : 'border-border-strong'}`}
            >
              <Text type="body" weight="semibold">
                {CMS_MESSAGES.locale.names[locale]}
              </Text>
              <Text type="supporting" size="xsm" color="secondary">
                {isReady ? LIST_COPY.localeReady : LIST_COPY.localeMissing}
              </Text>
            </VStack>
          )
        })}
      </Grid>
    </VStack>
  )
}
