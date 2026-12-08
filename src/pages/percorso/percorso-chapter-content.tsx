import { Grid } from '@astryxdesign/core/Grid'
import { Link } from '@astryxdesign/core/Link'
import { List, ListItem } from '@astryxdesign/core/List'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'

import { usePlainText } from '../../entities/metric/use-plain-text'
import { toMilestonePeriodText } from '../../entities/milestone/to-milestone-period-text'
import type {
  PercorsoMilestone,
  ReadyPercorso,
} from '../../entities/percorso/percorso-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { toCtaHref } from '../../shared/i18n/to-cta-href'
import { PERCORSO_COPY } from './percorso-copy'

/** The opening chapter under its heading: the lead and the stats. */
export function PercorsoOpeningContent({
  percorso,
}: {
  percorso: ReadyPercorso
}) {
  const toText = usePlainText()
  const lead = toText(percorso.lead)
  return (
    <Stack gap={6}>
      {lead !== '' && (
        <Text type="large" as="p">
          {lead}
        </Text>
      )}
      {percorso.stats.length > 0 && (
        <MetadataList columns={2} label={{ position: 'top' }}>
          {percorso.stats.map((stat, statIndex) => (
            <MetadataListItem
              key={`${toText(stat.label)}#${String(statIndex)}`}
              label={toText(stat.label)}
            >
              {toText(stat.value)}
            </MetadataListItem>
          ))}
        </MetadataList>
      )}
    </Stack>
  )
}

/**
 * One step under its heading (its role): the year it began as a large
 * numeral (decoration), its period, a line, what was done and the
 * technologies.
 */
export function PercorsoMilestoneContent({
  milestone,
  locale,
}: {
  milestone: PercorsoMilestone
  locale: Locale
}) {
  const toText = usePlainText()
  const note = toText(milestone.note)
  return (
    <Stack gap={4}>
      <Text type="display-1" color="secondary" aria-hidden="true">
        {String(milestone.startedOn.year)}
      </Text>
      <Text type="code" color="secondary">
        {toMilestonePeriodText(
          milestone,
          locale,
          PERCORSO_COPY[locale].ongoing,
        )}
      </Text>
      {note !== '' && (
        <Text type="large" as="p">
          {note}
        </Text>
      )}
      {milestone.bullets.length > 0 && (
        <List density="compact">
          {milestone.bullets.map((bullet, bulletIndex) => (
            <ListItem
              key={`${toText(bullet)}#${String(bulletIndex)}`}
              label={toText(bullet)}
            />
          ))}
        </List>
      )}
      {milestone.tags.length > 0 && (
        <Stack direction="horizontal" gap={2} className="flex-wrap">
          {milestone.tags.map((tag, tagIndex) => (
            <Token
              key={`${toText(tag)}#${String(tagIndex)}`}
              label={toText(tag)}
            />
          ))}
        </Stack>
      )}
    </Stack>
  )
}

/** The closing chapter under its heading: skills, languages and the way on. */
export function PercorsoClosingContent({
  percorso,
  locale,
}: {
  percorso: ReadyPercorso
  locale: Locale
}) {
  const toText = usePlainText()
  const copy = PERCORSO_COPY[locale]
  const languages = toText(percorso.languages)
  return (
    <Stack gap={6}>
      <Grid columns={{ minWidth: 200 }} gap={3}>
        {(['frontend', 'backend', 'infra'] as const).map((area) => (
          <Stack key={area} gap={1}>
            <Text type="label">{copy.skills[area]}</Text>
            <Text type="supporting">{toText(percorso.skills[area])}</Text>
          </Stack>
        ))}
      </Grid>
      {languages !== '' && (
        <Text type="body" as="p" color="secondary">
          {`${copy.languagesLabel}: ${languages}`}
        </Text>
      )}
      <Link href={toCtaHref('/lavori', locale)}>{copy.workLink}</Link>
    </Stack>
  )
}
