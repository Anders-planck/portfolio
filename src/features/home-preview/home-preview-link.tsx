import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Link } from '@astryxdesign/core/Link'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useMutation } from 'convex/react'
import type { FunctionArgs } from 'convex/server'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'

const PREVIEW_COPY = CMS_HOME_MESSAGES.preview

type DocumentRef = Pick<
  FunctionArgs<typeof api.content.createPreviewToken>,
  'collection' | 'key'
>

type PreviewState =
  { kind: 'idle' } | { kind: 'ready'; href: string } | { kind: 'failed' }

/** Where Home's preview of a token lives, in the locale being edited. */
export function toHomePreviewHref(token: string, locale: Locale) {
  return `${toPathnameInLocale('/anteprima', locale)}?token=${encodeURIComponent(token)}`
}

/**
 * "Anteprima": signs a preview link for a document previewed on Home, in the
 * locale being edited (an hour, ADR 0003), then offers it, opening in a new tab so
 * the editor stays where it is. Disabled while edits are unsaved, since
 * preview shows the saved draft.
 */
export function HomePreviewLink({
  document,
  locale,
  isDisabled,
}: {
  document: DocumentRef
  locale: Locale
  isDisabled: boolean
}) {
  const createPreviewToken = useMutation(api.content.createPreviewToken)
  const [previewState, setPreviewState] = useState<PreviewState>({
    kind: 'idle',
  })

  return (
    <VStack gap={2}>
      <HStack gap={3} align="center">
        <Button
          label={PREVIEW_COPY.create}
          isDisabled={isDisabled}
          clickAction={async () => {
            try {
              const { token } = await createPreviewToken({
                ...document,
                locale,
              })
              setPreviewState({
                kind: 'ready',
                href: toHomePreviewHref(token, locale),
              })
            } catch {
              setPreviewState({ kind: 'failed' })
            }
          }}
        />
        {previewState.kind === 'ready' && (
          <Link href={previewState.href} target="_blank" isExternalLink>
            {PREVIEW_COPY.open}
          </Link>
        )}
      </HStack>
      {previewState.kind === 'ready' && (
        <Text type="supporting">{PREVIEW_COPY.hint}</Text>
      )}
      {previewState.kind === 'failed' && (
        <Banner status="error" title={PREVIEW_COPY.failed} />
      )}
    </VStack>
  )
}
