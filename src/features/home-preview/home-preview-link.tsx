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

interface HomePreviewTarget {
  document: DocumentRef
  locale: Locale
  isDisabled: boolean
  /** The button's words, where a screen's mockup has its own. */
  label?: string
  /** `sm` inside a panel, as the boards draw it. */
  size?: 'sm' | 'md'
}

/**
 * "Anteprima": signs a preview link for a document previewed on Home, in the
 * locale being edited (an hour, ADR 0003), then offers it, opening in a new
 * tab so the editor stays where it is. Disabled while edits are unsaved,
 * since preview shows the saved draft. In parts, for a screen that lays them
 * out itself; `link` and `notice` are null until there is something to show.
 */
export function useHomePreviewLink({
  document,
  locale,
  isDisabled,
  label = PREVIEW_COPY.create,
  size = 'md',
}: HomePreviewTarget) {
  const createPreviewToken = useMutation(api.content.createPreviewToken)
  const [previewState, setPreviewState] = useState<PreviewState>({
    kind: 'idle',
  })

  const button = (
    <Button
      size={size}
      label={label}
      isDisabled={isDisabled}
      clickAction={async () => {
        try {
          const { token } = await createPreviewToken({ ...document, locale })
          setPreviewState({
            kind: 'ready',
            href: toHomePreviewHref(token, locale),
          })
        } catch {
          setPreviewState({ kind: 'failed' })
        }
      }}
    />
  )
  switch (previewState.kind) {
    case 'idle':
      return { button, link: null, notice: null }
    case 'ready':
      return {
        button,
        link: (
          <Link href={previewState.href} target="_blank" isExternalLink>
            {PREVIEW_COPY.open}
          </Link>
        ),
        notice: <Text type="supporting">{PREVIEW_COPY.hint}</Text>,
      }
    case 'failed':
      return {
        button,
        link: null,
        notice: <Banner status="error" title={PREVIEW_COPY.failed} />,
      }
  }
}

/** The preview button with its link and notice beneath the editor's bar. */
export function HomePreviewLink(target: HomePreviewTarget) {
  const { button, link, notice } = useHomePreviewLink(target)
  return (
    <VStack gap={2}>
      <HStack gap={3} align="center">
        {button}
        {link}
      </HStack>
      {notice}
    </VStack>
  )
}
