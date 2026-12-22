import { VStack } from '@astryxdesign/core/Stack'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { useState } from 'react'

import type {
  ProjectContent,
  ProjectEdit,
  ProjectFields,
} from '../../entities/project/project-draft'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { AiTab } from './ai-tab'
import { CardTab } from './card-tab'
import { ChaptersTab } from './chapters-tab'
import type { ProjectTabProps } from './project-tab-props'
import { SeoTab } from './seo-tab'
import { SlabTab } from './slab-tab'
import { StatsTab } from './stats-tab'

const EDITOR_COPY = CMS_PROJECT_MESSAGES.editor

type ProjectTabName = keyof typeof EDITOR_COPY.tabs

/** The tabs in the order of the mockup `cms-progetto`. */
const TABS: readonly {
  name: ProjectTabName
  Panel: (props: ProjectTabProps) => React.JSX.Element
}[] = [
  { name: 'card', Panel: CardTab },
  { name: 'stats', Panel: StatsTab },
  { name: 'chapters', Panel: ChaptersTab },
  { name: 'ai', Panel: AiTab },
  { name: 'slab', Panel: SlabTab },
  { name: 'seo', Panel: SeoTab },
]

function toPanelId(name: ProjectTabName) {
  return `project-panel-${name}`
}

/**
 * The project form in one locale, in tabs (Scheda, Numeri, Capitoli, AI,
 * Lastra 3D, SEO). It owns the values being typed (LEN-05) across tabs and
 * hands each change to `onEdit`, which saves it; the CMS keys it by locale.
 */
export function ProjectEditor({
  initialFields,
  initialContent,
  onEdit,
  renderAssistant,
  metricChoices,
}: {
  metricChoices: ProjectTabProps['metricChoices']
  initialFields: ProjectFields
  initialContent: ProjectContent
  onEdit: (edit: ProjectEdit) => void
  /** The AI assistant for a text field, shown under it. */
  renderAssistant?: ProjectTabProps['renderAssistant']
}) {
  const [fields, setFields] = useState(initialFields)
  const [content, setContent] = useState(initialContent)
  const [activeTab, setActiveTab] = useState<ProjectTabName>('card')

  const tabProps: ProjectTabProps = {
    fields,
    content,
    metricChoices,
    onFieldsChange: (edit) => {
      setFields((current) => ({ ...current, ...edit }))
      onEdit({ fields: edit })
    },
    onContentChange: (edit) => {
      setContent((current) => ({ ...current, ...edit }))
      onEdit({ content: edit })
    },
    ...(renderAssistant === undefined ? {} : { renderAssistant }),
  }
  const active = TABS.find((tab) => tab.name === activeTab) ?? TABS[0]

  return (
    <VStack gap={6}>
      <TabList
        role="tablist"
        aria-label={EDITOR_COPY.tabsLabel}
        value={activeTab}
        hasDivider
        onChange={(value) => {
          const next = TABS.find((tab) => tab.name === value)
          if (next !== undefined) {
            setActiveTab(next.name)
          }
        }}
      >
        {TABS.map(({ name }) => (
          <Tab
            key={name}
            value={name}
            label={EDITOR_COPY.tabs[name]}
            panelId={toPanelId(name)}
          />
        ))}
      </TabList>
      {active !== undefined && (
        <VStack
          role="tabpanel"
          id={toPanelId(active.name)}
          aria-label={EDITOR_COPY.tabs[active.name]}
        >
          <active.Panel {...tabProps} />
        </VStack>
      )}
    </VStack>
  )
}
