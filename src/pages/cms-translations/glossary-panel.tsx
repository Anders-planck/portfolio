import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { useState } from 'react'

import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { type GlossaryDraft, GlossaryForm } from './glossary-form'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type { GlossaryEntry, GlossarySaveOutcome } from './translations-types'

const { glossary: GLOSSARY_COPY } = TRANSLATIONS_MESSAGES

const EMPTY_DRAFT: GlossaryDraft = {
  term: '',
  ruleKind: 'keep',
  en: '',
  fr: '',
  de: '',
}

export interface GlossaryPanelProps {
  entries: GlossaryEntry[]
  onClose: () => void
  onSave: (entry: GlossaryEntry) => Promise<GlossarySaveOutcome>
  onRemove: (term: string) => Promise<void>
}

function toRuleText({ rule }: GlossaryEntry) {
  return rule.kind === 'keep'
    ? GLOSSARY_COPY.keep
    : GLOSSARY_COPY.translate(rule.en, rule.fr, rule.de)
}

function toEntry({ term, ruleKind, en, fr, de }: GlossaryDraft): GlossaryEntry {
  return {
    term,
    rule:
      ruleKind === 'keep'
        ? { kind: 'keep' }
        : { kind: 'translate', en, fr, de },
  }
}

/**
 * Glossario del sito (board `TraduzioniGlossario`): the words a translation
 * keeps or renames. The assistant reads it before every translation.
 */
export function GlossaryPanel({
  entries,
  onClose,
  onSave,
  onRemove,
}: GlossaryPanelProps) {
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [outcome, setOutcome] = useState<
    keyof typeof GLOSSARY_COPY.outcomes | null
  >(null)
  const takeRefusal = useBackendRefusal()

  const attempt = async (write: () => Promise<void>) => {
    setOutcome(null)
    try {
      await write()
    } catch (error: unknown) {
      if (!takeRefusal(error)) {
        setOutcome('failed')
      }
    }
  }

  const add = () =>
    attempt(async () => {
      const saved = await onSave(toEntry(draft))
      if (saved.kind === 'saved') {
        setDraft({ ...EMPTY_DRAFT, ruleKind: draft.ruleKind })
        setOutcome('saved')
        return
      }
      setOutcome(saved.reason)
    })

  return (
    <CmsPanel
      isOpen
      itemKey="glossary"
      title={GLOSSARY_COPY.title}
      description={GLOSSARY_COPY.hint}
      onClose={onClose}
      footer={
        <Button
          size="lg"
          variant="primary"
          className="flex-1"
          label={GLOSSARY_COPY.add.submit}
          clickAction={add}
        />
      }
    >
      {entries.length === 0 ? (
        <Text color="secondary">{GLOSSARY_COPY.empty}</Text>
      ) : (
        <CmsList label={GLOSSARY_COPY.listLabel}>
          {entries.map((entry) => (
            <CmsRow
              key={entry.term}
              title={entry.term}
              description={toRuleText(entry)}
              end={
                <Button
                  size="sm"
                  label={GLOSSARY_COPY.remove}
                  aria-label={GLOSSARY_COPY.removeTerm(entry.term)}
                  clickAction={() => attempt(() => onRemove(entry.term))}
                />
              }
            />
          ))}
        </CmsList>
      )}
      <GlossaryForm draft={draft} onChange={setDraft} />
      {outcome !== null && (
        <CmsNotice
          tone={outcome === 'saved' ? 'ok' : 'err'}
          lead={GLOSSARY_COPY.outcomes[outcome]}
        />
      )}
    </CmsPanel>
  )
}
