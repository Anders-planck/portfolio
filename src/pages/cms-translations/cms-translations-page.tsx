import { Banner } from '@astryxdesign/core/Banner'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { AiAssist } from '../../features/ai-assist/ai-assist'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { GlossaryPanel } from './glossary-panel'
import { toContentLabel } from './to-translation-cell'
import { TranslationEditor } from './translation-editor'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import { TranslationsPage } from './translations-page'
import type {
  TranslationOverview,
  TranslationTarget,
} from './translations-types'
import { useSerialSaves } from './use-serial-saves'

const OVERVIEW_QUERY_OPTIONS = convexQueryOptions(
  api.translations.getOverview,
  {},
)
const GLOSSARY_QUERY_OPTIONS = convexQueryOptions(
  api.translations.listGlossaryTerms,
  {},
)

const { editor: EDITOR_COPY } = TRANSLATIONS_MESSAGES

/** The document the owner opened, Italian beside the chosen locale. */
function OpenedDocument({
  target,
  overview,
}: {
  target: TranslationTarget
  overview: TranslationOverview
}) {
  const document = useQuery(
    convexQueryOptions(api.translations.getDocument, target),
  )
  const saveText = useMutation(api.translations.saveText)
  const markReviewed = useMutation(api.translations.markReviewed)
  const inTurn = useSerialSaves(
    document.data?.status === 'ready' ? document.data.revision : 0,
  )

  if (document.isError) {
    return <Banner status="error" title={EDITOR_COPY.loadFailed} />
  }
  if (document.isPending) {
    return <Text role="status">{TRANSLATIONS_MESSAGES.loading}</Text>
  }
  if (document.data.status === 'missing') {
    return <Banner status="info" title={EDITOR_COPY.gone} />
  }
  const { rows } = document.data
  const row = overview.find(
    ({ collection, key }) =>
      collection === target.document.collection && key === target.document.key,
  )
  const language = TRANSLATIONS_MESSAGES.languages[target.locale]
  return (
    <TranslationEditor
      title={EDITOR_COPY.title(
        row === undefined ? '' : toContentLabel(row),
        language,
      )}
      locale={target.locale}
      language={language}
      rows={rows}
      onSaveText={(field, text) =>
        inTurn((revision) =>
          saveText({
            document: target.document,
            locale: target.locale,
            field,
            text,
            revision,
          }),
        )
      }
      renderAssistant={({ field, currentText, onApply }) => (
        <AiAssist
          target={{
            kind: 'field',
            collection: target.document.collection,
            key: target.document.key,
            field,
            locale: target.locale,
          }}
          modes={['translate']}
          currentText={currentText}
          onApply={onApply}
        />
      )}
      onMarkReviewed={(fields) =>
        inTurn((revision) =>
          markReviewed({
            document: target.document,
            locale: target.locale,
            fields,
            revision,
          }),
        )
      }
    />
  )
}

function GlossarySection() {
  const entries = useQuery(GLOSSARY_QUERY_OPTIONS)
  const saveEntry = useMutation(api.translations.saveGlossaryEntry)
  const removeEntry = useMutation(api.translations.removeGlossaryEntry)
  if (entries.isError) {
    return <Banner status="error" title={TRANSLATIONS_MESSAGES.loadFailed} />
  }
  if (entries.isPending) {
    return <Text role="status">{TRANSLATIONS_MESSAGES.loading}</Text>
  }
  return (
    <GlossaryPanel
      entries={entries.data}
      onSave={(entry) => saveEntry(entry)}
      onRemove={async (term) => {
        await removeEntry({ term })
      }}
    />
  )
}

/**
 * `/cms/traduzioni`: the Traduzioni screen on the owner's Convex functions
 * (ticket 13). `TranslationsPage` renders what it is given; this reads the
 * matrix and wires the document and the glossary.
 */
export function CmsTranslationsPage() {
  const overview = useQuery(OVERVIEW_QUERY_OPTIONS)
  const [selected, setSelected] = useState<TranslationTarget | null>(null)

  if (overview.isError) {
    return <Banner status="error" title={TRANSLATIONS_MESSAGES.loadFailed} />
  }
  if (overview.isPending) {
    return <Text role="status">{TRANSLATIONS_MESSAGES.loading}</Text>
  }
  return (
    <TranslationsPage
      overview={overview.data}
      selected={selected}
      onSelect={setSelected}
      editor={
        selected === null ? null : (
          <OpenedDocument
            key={`${selected.document.collection}/${selected.document.key}/${selected.locale}`}
            target={selected}
            overview={overview.data}
          />
        )
      }
      glossary={<GlossarySection />}
    />
  )
}
