import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Heading, Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Token } from '@astryxdesign/core/Token'
import { useState } from 'react'

import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { RULES_MESSAGES } from './rules-messages'
import type { TermAddOutcome, TermRemoveOutcome } from './rules-overview'

export interface ReservedTermsPanelProps {
  reservedTermCount: number
  onAddTerm: (term: string) => Promise<TermAddOutcome>
  onRemoveTerm: (term: string) => Promise<TermRemoveOutcome>
}

const TERMS_COPY = RULES_MESSAGES.reservedTerms

/** More chips than this say nothing more than the count does. */
const MAX_MASKED_CHIPS = 24

type OutcomeKey = keyof typeof TERMS_COPY.outcomes

const OUTCOME_STATUS = {
  added: 'success',
  removed: 'success',
  'already-present': 'info',
  'not-found': 'warning',
  'limit-reached': 'warning',
  empty: 'warning',
  'too-short': 'warning',
  'too-many-words': 'warning',
  failed: 'error',
} as const satisfies Record<OutcomeKey, string>

function toOutcomeKey(outcome: TermAddOutcome | TermRemoveOutcome): OutcomeKey {
  return outcome.kind === 'refused' ? outcome.reason : outcome.kind
}

/**
 * Regole, the reserved terms (ADR 0009): masked chips and a count, never a
 * term. The owner types a term to add it or, typed again, to remove it; the
 * field is a password field so the term is not on screen while typed, and
 * it empties after every answer.
 */
export function ReservedTermsPanel({
  reservedTermCount,
  onAddTerm,
  onRemoveTerm,
}: ReservedTermsPanelProps) {
  const [term, setTerm] = useState('')
  const [outcomeKey, setOutcomeKey] = useState<OutcomeKey | null>(null)
  const takeRefusal = useBackendRefusal()

  const submitTerm = async (
    send: (term: string) => Promise<TermAddOutcome | TermRemoveOutcome>,
  ) => {
    setOutcomeKey(null)
    try {
      setOutcomeKey(toOutcomeKey(await send(term)))
      setTerm('')
    } catch (error) {
      // Only a lost save is shown here; a backend refusal goes to the route.
      if (!takeRefusal(error)) {
        setOutcomeKey('failed')
      }
    }
  }

  return (
    <Card>
      <VStack gap={3}>
        <Heading level={2}>{TERMS_COPY.title}</Heading>
        {reservedTermCount > 0 && (
          <HStack gap={2} wrap="wrap">
            {Array.from(
              { length: Math.min(reservedTermCount, MAX_MASKED_CHIPS) },
              (_chip, position) => (
                <Token key={position} label={TERMS_COPY.mask} size="sm" />
              ),
            )}
          </HStack>
        )}
        <Text>
          {reservedTermCount === 0
            ? TERMS_COPY.none
            : TERMS_COPY.count(String(reservedTermCount))}
        </Text>
        <Text type="supporting" color="secondary">
          {TERMS_COPY.storage}
        </Text>
        <TextInput
          type="password"
          label={TERMS_COPY.fieldLabel}
          description={TERMS_COPY.fieldDescription}
          value={term}
          onChange={setTerm}
          autoComplete="off"
          hasSpellCheck={false}
        />
        <HStack gap={2}>
          <Button
            label={TERMS_COPY.add}
            variant="primary"
            isDisabled={term.trim() === ''}
            clickAction={() => submitTerm(onAddTerm)}
          />
          <Button
            label={TERMS_COPY.remove}
            isDisabled={term.trim() === ''}
            clickAction={() => submitTerm(onRemoveTerm)}
          />
        </HStack>
        {outcomeKey !== null && (
          <Banner
            status={OUTCOME_STATUS[outcomeKey]}
            title={TERMS_COPY.outcomes[outcomeKey]}
          />
        )}
      </VStack>
    </Card>
  )
}
