import { Button } from '@astryxdesign/core/Button'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { HStack } from '@astryxdesign/core/Stack'
import type { ReactNode } from 'react'

import { SaveStatus } from '../../entities/draft/save-status'
import type { SaveState } from '../../entities/draft/use-draft-autosave'
import { PublishOutcomeBanner } from '../../entities/release/publish-outcome-banner'
import {
  type DraftDocument,
  usePublishDraft,
} from '../../entities/release/use-publish-draft'
import {
  type HomePreviewTarget,
  useHomePreviewLink,
} from '../../features/home-preview/home-preview-link'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { isLocale, type Locale, LOCALES } from '../../shared/i18n/locale'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'

interface DraftHeaderProps {
  title: string
  /** One line about the screen; the save state follows it. */
  description: string
  document: DraftDocument
  revision: number | null
  saveState: SaveState
  onRetry: () => void
  /** A field holds something that cannot be saved: publishing waits. */
  isBlocked?: boolean
  /** The locale of the copy; a document with no copy to switch has none. */
  locale?: { value: Locale; onChange: (locale: Locale) => void }
  /** The draft's preview, where the screen has one. */
  preview?: Omit<HomePreviewTarget, 'isDisabled'>
  /** Given when the screen has a second publish button: one state for both. */
  publishing?: ReturnType<typeof usePublishDraft>
}

/**
 * The top of an editor of a draft document: its name, the autosave state
 * (resolution 14), the locale, the preview and publish. The locale switch,
 * preview and publish wait until every edit is saved, so they always act on
 * the draft the owner sees. What they answer is said under the header.
 */
export function DraftHeader({
  title,
  description,
  document,
  revision,
  saveState,
  onRetry,
  isBlocked = false,
  publishing,
  locale,
  preview,
}: DraftHeaderProps) {
  const isEverythingSaved = saveState.kind === 'saved'
  const own = usePublishDraft(document)
  const { publishState, publishDraft } = publishing ?? own
  const publish = (
    <Button
      variant="primary"
      className="min-w-fit"
      label={CMS_MESSAGES.publish.action}
      isDisabled={isBlocked || !isEverythingSaved || revision === null}
      clickAction={async () => {
        if (revision !== null) {
          await publishDraft(revision)
        }
      }}
    />
  )
  const header = (actions: ReactNode) => (
    <CmsPageHeader
      title={title}
      description={
        // One line of text with the save state in it, as the boards write it.
        <>
          {/* One run of text, as the boards write it: split, it is shaped
              a third of a pixel narrower. */}
          {`${description} · `}
          <HStack className="inline-flex align-[-3px] *:gap-1.25 **:text-(length:--font-size-sm) **:leading-phone-lead **:text-secondary [&_svg]:size-3.75">
            <SaveStatus saveState={saveState} onRetry={onRetry} />
          </HStack>
        </>
      }
      actions={
        <>
          {locale !== undefined && (
            <SegmentedControl
              label={CMS_MESSAGES.locale.label}
              value={locale.value}
              isDisabled={!isEverythingSaved}
              size="lg"
              // On phones the header's actions share the row: the codes keep
              // their own width.
              className="flex-none!"
              onChange={(value) => {
                if (isLocale(value)) {
                  locale.onChange(value)
                }
              }}
            >
              {LOCALES.map((entry) => (
                <SegmentedControlItem
                  key={entry}
                  value={entry}
                  label={CMS_MESSAGES.locale.names[entry]}
                />
              ))}
            </SegmentedControl>
          )}
          {actions}
          {publish}
        </>
      }
    />
  )
  const outcome = <PublishOutcomeBanner publishState={publishState} />
  return preview === undefined ? (
    <>
      {header(null)}
      {outcome}
    </>
  ) : (
    <PreviewedHeader
      target={{
        ...preview,
        isDisabled: !isEverythingSaved || revision === null,
      }}
      header={header}
      outcome={outcome}
    />
  )
}

/** The header with the preview button, and the link it answers under it. */
function PreviewedHeader({
  target,
  header,
  outcome,
}: {
  target: HomePreviewTarget
  header: (actions: ReactNode) => ReactNode
  outcome: ReactNode
}) {
  const { button, notice } = useHomePreviewLink(target)
  return (
    <>
      {header(button)}
      {notice}
      {outcome}
    </>
  )
}
