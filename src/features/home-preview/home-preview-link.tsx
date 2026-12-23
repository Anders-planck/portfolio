import { Button } from '@astryxdesign/core/Button'
import { Link } from '@astryxdesign/core/Link'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { useMutation } from 'convex/react'
import type { FunctionArgs } from 'convex/server'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'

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

export interface HomePreviewTarget {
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
 * out itself; `notice` is null until there is something to say.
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
      // Beside others it wraps to a new row instead of cutting its name.
      className="min-w-fit"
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
      return { button, notice: null }
    case 'ready':
      return {
        button,
        notice: (
          <CmsNotice
            tone="info"
            icon="external"
            action={
              <Link href={previewState.href} target="_blank" isExternalLink>
                {PREVIEW_COPY.open}
              </Link>
            }
          >
            {PREVIEW_COPY.hint}
          </CmsNotice>
        ),
      }
    case 'failed':
      return {
        button,
        notice: <CmsNotice tone="err">{PREVIEW_COPY.failed}</CmsNotice>,
      }
  }
}

/** The preview button with what it answers beneath. */
export function HomePreviewLink(target: HomePreviewTarget) {
  const { button, notice } = useHomePreviewLink(target)
  return (
    <VStack gap={2}>
      <HStack>{button}</HStack>
      {notice}
    </VStack>
  )
}
