import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Heading, Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Token } from '@astryxdesign/core/Token'
import { useState } from 'react'

import { useHeldBackState } from '../../entities/draft/leave-guard'
import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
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

/**
 * The term being typed, only in this component's state: leaving the screen
 * with one asks first. Leaving never adds or removes it: only the buttons do.
 */
function useTypedTerm() {
  const term = useHeldBackState('', (typed) => typed.trim() !== '')
  return [term.value, term.set] as const
}

const OUTCOME_TONES = {
  added: 'ok',
  removed: 'ok',
  'already-present': 'info',
  'not-found': 'warn',
  'limit-reached': 'warn',
  empty: 'warn',
  'too-short': 'warn',
  'too-many-words': 'warn',
  failed: 'err',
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
  const [term, setTerm] = useTypedTerm()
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
    <CmsBox>
      <VStack className="w-full gap-3">
        <HStack align="center" justify="between" gap={2}>
          <Heading level={3} accessibilityLevel={2}>
            {TERMS_COPY.title}
          </Heading>
          {reservedTermCount > 0 && (
            <Token label={TERMS_COPY.count(reservedTermCount)} />
          )}
        </HStack>
        {reservedTermCount === 0 ? (
          <Text color="secondary">{TERMS_COPY.none}</Text>
        ) : (
          <Grid columns={4} gap={2} aria-label={TERMS_COPY.masks} role="img">
            {Array.from(
              { length: Math.min(reservedTermCount, MAX_MASKED_CHIPS) },
              (_chip, position) => (
                <Center
                  key={position}
                  className="border-border bg-surface h-7.5 rounded-(--radius-inner) border tracking-(--spacing-0-5)"
                >
                  <Text color="secondary">{TERMS_COPY.mask}</Text>
                </Center>
              ),
            )}
          </Grid>
        )}
        <TextInput
          type="password"
          label={TERMS_COPY.fieldLabel}
          placeholder={TERMS_COPY.fieldPlaceholder}
          value={term}
          onChange={setTerm}
          autoComplete="off"
          hasSpellCheck={false}
        />
        <HStack gap={2} className="*:flex-1">
          <Button
            label={TERMS_COPY.add}
            variant="primary"
            isDisabled={term.trim() === ''}
            clickAction={() => submitTerm(onAddTerm)}
          />
          <Button
            label={TERMS_COPY.remove}
            className="bg-surface"
            isDisabled={term.trim() === ''}
            clickAction={() => submitTerm(onRemoveTerm)}
          />
        </HStack>
        {outcomeKey !== null && (
          <CmsNotice
            tone={OUTCOME_TONES[outcomeKey]}
            lead={TERMS_COPY.outcomes[outcomeKey]}
          />
        )}
        <Text
          type="supporting"
          color="secondary"
          className="text-xs leading-(--text-body-leading)"
        >
          {TERMS_COPY.storage}
        </Text>
      </VStack>
    </CmsBox>
  )
}
