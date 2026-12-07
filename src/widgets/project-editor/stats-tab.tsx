import { Section } from '@astryxdesign/core/Section'
import { TextInput } from '@astryxdesign/core/TextInput'

import type { ProjectStat } from '../../entities/project/project-draft'
import { MAX_PROJECT_LIST_ITEMS } from '../../entities/project/project-options'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { ListEditor } from './list-editor'
import type { ProjectTabProps } from './project-tab-props'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/**
 * Numeri: the "In breve" figures. A value is a `{{m:key}}` reference to a
 * verified metric, never a number typed by hand (ADR 0004).
 */
export function StatsTab({ content, onContentChange }: ProjectTabProps) {
  return (
    <Section>
      <ListEditor<ProjectStat>
        title={FIELD_COPY.statsTitle}
        description={FIELD_COPY.statsHelp}
        items={content.stats}
        maxItems={MAX_PROJECT_LIST_ITEMS}
        emptyText={FIELD_COPY.statsEmpty}
        addLabel={FIELD_COPY.addStat}
        toRemoveLabel={(stat) =>
          FIELD_COPY.removeStat(
            stat.label === '' ? FIELD_COPY.untitledStat : stat.label,
          )
        }
        createItem={() => ({ label: '', value: '' })}
        renderRow={(stat, replaceStat) => (
          <>
            <TextInput
              label={FIELD_COPY.statLabel}
              value={stat.label}
              onChange={(label) => {
                replaceStat({ ...stat, label })
              }}
            />
            <TextInput
              label={FIELD_COPY.statValue}
              value={stat.value}
              onChange={(value) => {
                replaceStat({ ...stat, value })
              }}
            />
          </>
        )}
        onChange={(stats) => {
          onContentChange({ stats })
        }}
      />
    </Section>
  )
}
