import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Heading } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

import { CmsBox } from '../../shared/ui/cms/cms-box'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type { GlossaryEntry } from './translations-types'

const { glossary: GLOSSARY_COPY } = TRANSLATIONS_MESSAGES

type RuleKind = GlossaryEntry['rule']['kind']

const RULE_OPTIONS = [
  { value: 'keep', label: GLOSSARY_COPY.add.keep },
  { value: 'translate', label: GLOSSARY_COPY.add.translate },
]

const LANGUAGES = ['en', 'fr', 'de'] as const

function isRuleKind(value: string | null): value is RuleKind {
  return RULE_OPTIONS.some((option) => option.value === value)
}

export interface GlossaryDraft {
  term: string
  ruleKind: RuleKind
  en: string
  fr: string
  de: string
}

/** A new term: kept as it is, or renamed in English, French and German. */
export function GlossaryForm({
  draft,
  onChange,
}: {
  draft: GlossaryDraft
  onChange: (draft: GlossaryDraft) => void
}) {
  return (
    <CmsBox>
      <VStack className="w-full gap-3">
        <Heading level={3}>{GLOSSARY_COPY.add.title}</Heading>
        <TextInput
          label={GLOSSARY_COPY.add.term}
          value={draft.term}
          onChange={(term) => {
            onChange({ ...draft, term })
          }}
        />
        <Selector
          label={GLOSSARY_COPY.add.rule}
          options={RULE_OPTIONS}
          value={draft.ruleKind}
          onChange={(ruleKind) => {
            if (isRuleKind(ruleKind)) {
              onChange({ ...draft, ruleKind })
            }
          }}
        />
        {draft.ruleKind === 'translate' && (
          <HStack className="gap-3 *:min-w-0 *:flex-1">
            {LANGUAGES.map((locale) => (
              <TextInput
                key={locale}
                label={GLOSSARY_COPY.add[locale]}
                value={draft[locale]}
                onChange={(value) => {
                  onChange({ ...draft, [locale]: value })
                }}
              />
            ))}
          </HStack>
        )}
      </VStack>
    </CmsBox>
  )
}
