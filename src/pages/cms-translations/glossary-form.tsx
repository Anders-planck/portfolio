import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Heading } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type { GlossaryEntry, GlossarySaveOutcome } from './translations-types'

const { glossary: GLOSSARY_COPY } = TRANSLATIONS_MESSAGES

type RuleKind = GlossaryEntry['rule']['kind']

const RULE_OPTIONS = [
  { value: 'keep', label: GLOSSARY_COPY.add.keep },
  { value: 'translate', label: GLOSSARY_COPY.add.translate },
]

const LANGUAGES = ['en', 'fr', 'de'] as const
const NO_LANGUAGES = { en: '', fr: '', de: '' }

// Grid takes its column width in px: the three languages in a row on a wide
// screen, one per line on a phone.
const LANGUAGE_MIN_WIDTH_PX = 120

function isRuleKind(value: string | null): value is RuleKind {
  return RULE_OPTIONS.some((option) => option.value === value)
}

export interface GlossaryFormProps {
  onSave: (entry: GlossaryEntry) => Promise<GlossarySaveOutcome>
}

/** Adds a term: kept as it is, or renamed in English, French and German. */
export function GlossaryForm({ onSave }: GlossaryFormProps) {
  const [term, setTerm] = useState('')
  const [ruleKind, setRuleKind] = useState<RuleKind>('keep')
  const [languages, setLanguages] = useState(NO_LANGUAGES)
  const [message, setMessage] = useState<string | null>(null)
  const takeRefusal = useBackendRefusal()

  const add = async () => {
    try {
      const outcome = await onSave({
        term,
        rule:
          ruleKind === 'keep'
            ? { kind: 'keep' }
            : { kind: 'translate', ...languages },
      })
      if (outcome.kind === 'saved') {
        setTerm('')
        setLanguages(NO_LANGUAGES)
        setMessage(GLOSSARY_COPY.outcomes.saved)
        return
      }
      setMessage(GLOSSARY_COPY.outcomes[outcome.reason])
    } catch (error: unknown) {
      if (!takeRefusal(error)) {
        setMessage(GLOSSARY_COPY.outcomes.failed)
      }
    }
  }

  return (
    <VStack gap={3}>
      <Heading level={3}>{GLOSSARY_COPY.add.title}</Heading>
      <TextInput
        label={GLOSSARY_COPY.add.term}
        value={term}
        onChange={setTerm}
      />
      <Selector
        label={GLOSSARY_COPY.add.rule}
        options={RULE_OPTIONS}
        value={ruleKind}
        onChange={(value) => {
          if (isRuleKind(value)) {
            setRuleKind(value)
          }
        }}
      />
      {ruleKind === 'translate' && (
        <Grid columns={{ minWidth: LANGUAGE_MIN_WIDTH_PX, max: 3 }} gap={3}>
          {LANGUAGES.map((locale) => (
            <TextInput
              key={locale}
              label={GLOSSARY_COPY.add[locale]}
              value={languages[locale]}
              onChange={(value) => {
                setLanguages((current) => ({ ...current, [locale]: value }))
              }}
            />
          ))}
        </Grid>
      )}
      <HStack gap={3} align="center">
        <Button
          variant="primary"
          label={GLOSSARY_COPY.add.submit}
          clickAction={add}
        />
        {message !== null && <Banner status="info" title={message} />}
      </HStack>
    </VStack>
  )
}
