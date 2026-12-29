import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { AiAssist } from '../../features/ai-assist/ai-assist'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
import { GlossaryPanel } from './glossary-panel'
import { toContentName, toTally, toTallySummary } from './to-translation-cell'
import { TranslationEditor } from './translation-editor'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import { TranslationsPage } from './translations-page'
import type {
  TranslationOverview,
  TranslationTarget,
} from './translations-types'
import { useKeptGlossaryDraft } from './use-kept-glossary-draft'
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

/** The name and kind the panel of a document starts from. */
function toPanelName(target: TranslationTarget, overview: TranslationOverview) {
  const row = overview.find(
    ({ collection, key }) =>
      collection === target.document.collection && key === target.document.key,
  )
  return row === undefined ? { name: '', kind: null } : toContentName(row)
}

function toTargetKey({ document, locale }: TranslationTarget) {
  return `${document.collection}/${document.key}/${locale}`
}

/** The document the owner opened, Italian beside the chosen locale. */
function OpenedDocument({
  target,
  overview,
  onClose,
}: {
  target: TranslationTarget
  overview: TranslationOverview
  onClose: () => void
}) {
  const document = useQuery(
    convexQueryOptions(api.translations.getDocument, target),
  )
  const saveText = useMutation(api.translations.saveText)
  const markReviewed = useMutation(api.translations.markReviewed)
  const inTurn = useSerialSaves(
    document.data?.status === 'ready' ? document.data.revision : 0,
  )
  const rows =
    document.data?.status === 'ready' ? document.data.rows : undefined
  const { name, kind } = toPanelName(target, overview)
  const summary =
    rows === undefined || rows.length === 0
      ? null
      : toTallySummary(toTally(rows))

  const toPlaceholder = () => {
    if (document.isError) {
      return <CmsNotice tone="err" lead={EDITOR_COPY.loadFailed} />
    }
    if (document.data?.status === 'missing') {
      return <CmsNotice tone="info" lead={EDITOR_COPY.gone} />
    }
    return rows === undefined ? <CmsLoading /> : undefined
  }

  return (
    <TranslationEditor
      itemKey={toTargetKey(target)}
      title={EDITOR_COPY.title(
        name,
        TRANSLATIONS_MESSAGES.languages[target.locale],
      )}
      description={[kind, summary].filter((part) => part !== null).join(' · ')}
      onClose={onClose}
      locale={target.locale}
      rows={rows ?? []}
      placeholder={toPlaceholder()}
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
      renderAssistant={({ field, currentText, onApply, isQuiet }) => (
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
          isQuiet={isQuiet}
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

/** What is beside the screen. */
type OpenPanel =
  | { kind: 'closed' }
  | { kind: 'glossary' }
  | { kind: 'document'; target: TranslationTarget }

const CLOSED: OpenPanel = { kind: 'closed' }

/**
 * `/cms/traduzioni`: the Traduzioni screen on the owner's Convex functions
 * (ticket 13). `TranslationsPage` renders what it is given; this reads the
 * matrix and wires the document and the glossary.
 */
export function CmsTranslationsPage() {
  const overview = useQuery(OVERVIEW_QUERY_OPTIONS)
  const entries = useQuery(GLOSSARY_QUERY_OPTIONS)
  const saveEntry = useMutation(api.translations.saveGlossaryEntry)
  const removeEntry = useMutation(api.translations.removeGlossaryEntry)
  const [openPanel, setOpenPanel] = useState(CLOSED)
  // A half-written term outlives its panel, while the screen is open.
  const [glossaryDraft, setGlossaryDraft] = useKeptGlossaryDraft()
  const close = () => {
    setOpenPanel(CLOSED)
  }

  if (overview.isError) {
    return <CmsNotice tone="err" lead={TRANSLATIONS_MESSAGES.loadFailed} />
  }
  if (overview.isPending) {
    return <CmsLoading />
  }

  const toPanel = () => {
    if (openPanel.kind === 'document') {
      return (
        <OpenedDocument
          key={toTargetKey(openPanel.target)}
          target={openPanel.target}
          overview={overview.data}
          onClose={close}
        />
      )
    }
    if (openPanel.kind === 'glossary' && entries.data !== undefined) {
      return (
        <GlossaryPanel
          entries={entries.data}
          keptDraft={glossaryDraft}
          onKeepDraft={setGlossaryDraft}
          onClose={close}
          onSave={(entry) => saveEntry(entry)}
          onRemove={async (term) => {
            await removeEntry({ term })
          }}
        />
      )
    }
    return null
  }

  return (
    <TranslationsPage
      overview={overview.data}
      selected={openPanel.kind === 'document' ? openPanel.target : null}
      onSelect={(target) => {
        setOpenPanel({ kind: 'document', target })
      }}
      glossaryCount={entries.data?.length}
      hasGlossaryFailed={entries.isError}
      isGlossaryOpen={openPanel.kind === 'glossary'}
      onOpenGlossary={() => {
        setOpenPanel({ kind: 'glossary' })
      }}
      panel={toPanel()}
    />
  )
}
