import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Stack'
import { Table, type TableColumn } from '@astryxdesign/core/Table'
import { Heading, Text } from '@astryxdesign/core/Text'
import { useState } from 'react'

import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { GlossaryForm, type GlossaryFormProps } from './glossary-form'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type { GlossaryEntry } from './translations-types'

const { glossary: GLOSSARY_COPY } = TRANSLATIONS_MESSAGES

export interface GlossaryPanelProps {
  entries: GlossaryEntry[]
  onSave: GlossaryFormProps['onSave']
  onRemove: (term: string) => Promise<void>
}

function toRuleText({ rule }: GlossaryEntry) {
  return rule.kind === 'keep'
    ? GLOSSARY_COPY.keep
    : GLOSSARY_COPY.translate(rule.en, rule.fr, rule.de)
}

/**
 * Glossario del sito (mockup `cms-traduzioni`): the words a translation
 * keeps or renames. The assistant reads it before every translation.
 */
export function GlossaryPanel({
  entries,
  onSave,
  onRemove,
}: GlossaryPanelProps) {
  const [hasRemoveFailed, setHasRemoveFailed] = useState(false)
  const takeRefusal = useBackendRefusal()

  const remove = async (term: string) => {
    setHasRemoveFailed(false)
    try {
      await onRemove(term)
    } catch (error: unknown) {
      if (!takeRefusal(error)) {
        setHasRemoveFailed(true)
      }
    }
  }

  const columns: TableColumn<GlossaryEntry & { id: string }>[] = [
    {
      key: 'term',
      header: GLOSSARY_COPY.columns.term,
      renderCell: (entry) => entry.term,
    },
    { key: 'rule', header: GLOSSARY_COPY.columns.rule, renderCell: toRuleText },
    {
      key: 'actions',
      header: GLOSSARY_COPY.columns.actions,
      renderCell: (entry) => (
        <Button
          size="sm"
          variant="ghost"
          label={GLOSSARY_COPY.remove(entry.term)}
          clickAction={() => remove(entry.term)}
        />
      ),
    },
  ]

  return (
    <VStack gap={4}>
      <Heading level={2}>{GLOSSARY_COPY.title}</Heading>
      {entries.length === 0 ? (
        <Text color="secondary">{GLOSSARY_COPY.empty}</Text>
      ) : (
        <Table
          aria-label={GLOSSARY_COPY.tableLabel}
          data={entries.map((entry) => ({ ...entry, id: entry.term }))}
          columns={columns}
          idKey="id"
        />
      )}
      {hasRemoveFailed && (
        <Banner status="error" title={GLOSSARY_COPY.outcomes.failed} />
      )}
      <Text type="supporting" color="secondary">
        {GLOSSARY_COPY.hint}
      </Text>
      <GlossaryForm onSave={onSave} />
    </VStack>
  )
}
